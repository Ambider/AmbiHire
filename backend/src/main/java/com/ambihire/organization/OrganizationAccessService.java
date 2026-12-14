package com.ambihire.organization;

import com.ambihire.common.ForbiddenException;
import com.ambihire.common.ResourceNotFoundException;
import com.ambihire.identity.User;
import com.ambihire.identity.UserRepository;
import com.ambihire.security.CurrentUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/**
 * Central authority for organisation-scoped authorization.
 *
 * <p>The organisation id and role in the JWT are treated as hints only. Every call
 * re-reads the user, membership and organisation from the database. Frontend-supplied
 * organisation ids never bypass this service.</p>
 */
@Service
public class OrganizationAccessService {
    private final OrganizationRepository organizations;
    private final OrganizationMemberRepository members;
    private final UserRepository users;
    private final CurrentUser currentUser;

    public OrganizationAccessService(OrganizationRepository organizations, OrganizationMemberRepository members,
                                     UserRepository users, CurrentUser currentUser) {
        this.organizations = organizations;
        this.members = members;
        this.users = users;
        this.currentUser = currentUser;
    }

    /** Revalidate the current user's access to an organisation with a required permission. */
    @Transactional(readOnly = true)
    public OrganizationContext requireAccess(UUID organizationId, OrganizationPermission permission) {
        return requireAccess(organizationId, currentUser.id(), permission);
    }

    /** Revalidate a specific user's access. Used by invitation/join-request flows on behalf of others. */
    @Transactional(readOnly = true)
    public OrganizationContext requireAccess(UUID organizationId, UUID userId, OrganizationPermission permission) {
        Organization organization = organizations.findById(organizationId)
                .orElseThrow(() -> new ResourceNotFoundException("Organisation not found"));
        User user = users.findById(userId)
                .filter(User::isActive)
                .orElseThrow(() -> new ForbiddenException("User account is unavailable or inactive"));

        OrganizationMember membership = members
                .findByOrganizationIdAndUserIdAndStatus(organizationId, userId, MembershipStatus.ACTIVE)
                .orElseThrow(() -> new ResourceNotFoundException("Organisation not found"));

        OrganizationContext context = new OrganizationContext(organizationId, user.getId(), membership.getRole(),
                organization, false);

        if (organization.isSuspended() && permission != OrganizationPermission.ORGANIZATION_READ) {
            throw new ForbiddenException("Organisation is suspended. Contact the AmbiHire platform administrator.");
        }
        if (!context.allows(permission)) {
            throw new ForbiddenException("You do not have permission to perform this action in this organisation");
        }
        return context;
    }

    /** Membership check without a specific permission (used for read-only discovery of own orgs). */
    @Transactional(readOnly = true)
    public OrganizationContext requireMember(UUID organizationId) {
        return requireAccess(organizationId, OrganizationPermission.ORGANIZATION_READ);
    }

    /**
     * Resolve the organisation for legacy, non-org-scoped endpoints such as {@code /api/jobs}.
     * Uses the token hint first and then falls back to a single active membership.
     */
    @Transactional(readOnly = true)
    public OrganizationContext requireActiveOrganization(OrganizationPermission permission) {
        UUID hinted = currentUser.organizationId().orElse(null);
        if (hinted != null) {
            OrganizationMember membership = members
                    .findByOrganizationIdAndUserIdAndStatus(hinted, currentUser.id(), MembershipStatus.ACTIVE)
                    .orElse(null);
            if (membership != null) return requireAccess(hinted, permission);
        }
        List<OrganizationMember> active = members.findByUserIdAndStatusOrderByCreatedAtAsc(
                currentUser.id(), MembershipStatus.ACTIVE);
        if (active.isEmpty()) {
            throw new ForbiddenException("This action requires an active organisation membership");
        }
        if (active.size() > 1) {
            throw new ForbiddenException("You belong to multiple organisations. Select an active organisation first");
        }
        return requireAccess(active.get(0).getOrganizationId(), permission);
    }

    /** Platform administrator override. Only Super Admin platform endpoints use this. */
    @Transactional(readOnly = true)
    public User requirePlatformAdmin() {
        User user = users.findById(currentUser.id())
                .filter(User::isActive)
                .orElseThrow(() -> new ForbiddenException("User account is unavailable or inactive"));
        if (user.getRole() != com.ambihire.common.Role.SUPER_ADMIN) {
            throw new ForbiddenException("Platform administrator access is required");
        }
        return user;
    }

    @Transactional(readOnly = true)
    public boolean isActiveMember(UUID organizationId, UUID userId) {
        return members.existsByOrganizationIdAndUserIdAndStatus(organizationId, userId, MembershipStatus.ACTIVE);
    }

    @Transactional(readOnly = true)
    public List<OrganizationMember> activeMemberships(UUID userId) {
        return members.findByUserIdAndStatusOrderByCreatedAtAsc(userId, MembershipStatus.ACTIVE);
    }
}
