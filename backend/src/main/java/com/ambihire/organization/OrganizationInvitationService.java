package com.ambihire.organization;

import com.ambihire.audit.AuditService;
import com.ambihire.common.BadRequestException;
import com.ambihire.common.ConflictException;
import com.ambihire.common.ForbiddenException;
import com.ambihire.common.ResourceNotFoundException;
import com.ambihire.identity.User;
import com.ambihire.identity.UserRepository;
import com.ambihire.mail.EmailDeliveryService;
import com.ambihire.notifications.NotificationService;
import com.ambihire.security.CurrentUser;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.UUID;

/**
 * Invitation-based onboarding. The raw token is emailed once and only its SHA-256 hash is stored.
 */
@Service
public class OrganizationInvitationService {
    private final OrganizationInvitationRepository invitations;
    private final OrganizationMemberRepository members;
    private final OrganizationRepository organizations;
    private final OrganizationAccessService access;
    private final UserRepository users;
    private final EmailDeliveryService email;
    private final NotificationService notifications;
    private final AuditService audit;
    private final CurrentUser currentUser;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${ambihire.organization.invitation.expiry-days:7}") private long expiryDays;
    @Value("${ambihire.mail.frontend-url:http://localhost:5173}") private String frontendUrl;

    public OrganizationInvitationService(OrganizationInvitationRepository invitations,
                                         OrganizationMemberRepository members,
                                         OrganizationRepository organizations,
                                         OrganizationAccessService access, UserRepository users,
                                         EmailDeliveryService email, NotificationService notifications,
                                         AuditService audit, CurrentUser currentUser) {
        this.invitations = invitations;
        this.members = members;
        this.organizations = organizations;
        this.access = access;
        this.users = users;
        this.email = email;
        this.notifications = notifications;
        this.audit = audit;
        this.currentUser = currentUser;
    }

    @Transactional
    public OrganizationDtos.InvitationResponse invite(UUID organizationId,
                                                      OrganizationDtos.InviteMemberRequest request) {
        OrganizationContext context = access.requireAccess(organizationId, OrganizationPermission.INVITATION_MANAGE);
        String emailAddress = request.email().trim().toLowerCase(Locale.ROOT);
        if (!emailAddress.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
            throw new BadRequestException("Enter a valid email address");
        }
        OrganizationRole role = request.role() == null ? OrganizationRole.HIRING_MANAGER : request.role();
        if (role == OrganizationRole.OWNER) {
            throw new BadRequestException("Ownership cannot be granted through an invitation");
        }
        if (role == OrganizationRole.ADMIN && context.role() != OrganizationRole.OWNER) {
            throw new ForbiddenException("Only an owner can invite an admin");
        }
        users.findByEmailIgnoreCase(emailAddress).ifPresent(user -> {
            if (members.existsByOrganizationIdAndUserIdAndStatus(organizationId, user.getId(), MembershipStatus.ACTIVE)) {
                throw new ConflictException("This user is already an active member of the organisation");
            }
        });
        if (invitations.existsByOrganizationIdAndEmailIgnoreCaseAndStatus(organizationId, emailAddress,
                OrganizationInvitationStatus.PENDING)) {
            throw new ConflictException("A pending invitation already exists for this email");
        }

        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        OrganizationInvitation invitation = new OrganizationInvitation();
        invitation.setOrganizationId(organizationId);
        invitation.setEmail(emailAddress);
        invitation.setRole(role);
        invitation.setStatus(OrganizationInvitationStatus.PENDING);
        invitation.setTokenHash(hash(rawToken));
        invitation.setInvitedBy(context.userId());
        invitation.setExpiresAt(Instant.now().plus(expiryDays, ChronoUnit.DAYS));
        invitation = invitations.save(invitation);

        String link = frontendUrl + "/organization-invitations/accept?token=" + rawToken;
        try {
            email.send(emailAddress, "You are invited to join an organisation on AmbiHire",
                    "You have been invited as " + role.name() + ". Accept the invitation: " + link
                            + " This link expires in " + expiryDays + " days.");
        } catch (RuntimeException ex) {
            // Token is not logged. The invitation remains pending and can be re-sent by an admin.
            org.slf4j.LoggerFactory.getLogger(getClass())
                    .warn("Invitation email delivery failed for organisation {}: {}", organizationId, ex.getMessage());
        }
        audit.recordForOrganization(organizationId, context.userId(), "ORGANIZATION_INVITATION_CREATED",
                "ORGANIZATION_INVITATION", invitation.getId(), "email=" + emailAddress + "; role=" + role.name());
        return toResponse(invitation);
    }

    @Transactional(readOnly = true)
    public Page<OrganizationDtos.InvitationResponse> list(UUID organizationId, int page, int size) {
        access.requireAccess(organizationId, OrganizationPermission.MEMBER_READ);
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        return invitations.findByOrganizationIdOrderByCreatedAtDesc(organizationId, pageable).map(this::toResponse);
    }

    @Transactional
    public void revoke(UUID organizationId, UUID invitationId) {
        OrganizationContext context = access.requireAccess(organizationId, OrganizationPermission.INVITATION_MANAGE);
        OrganizationInvitation invitation = invitations.findByIdAndOrganizationId(invitationId, organizationId)
                .orElseThrow(() -> new ResourceNotFoundException("Invitation not found"));
        if (invitation.getStatus() != OrganizationInvitationStatus.PENDING) {
            throw new BadRequestException("Only pending invitations can be revoked");
        }
        invitation.setStatus(OrganizationInvitationStatus.REVOKED);
        invitations.save(invitation);
        audit.recordForOrganization(organizationId, context.userId(), "ORGANIZATION_INVITATION_REVOKED",
                "ORGANIZATION_INVITATION", invitationId, null);
    }

    /** Accept an invitation as the currently authenticated user. Email ownership is proven by the session. */
    @Transactional
    public OrganizationDtos.InvitationAcceptanceResponse accept(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) throw new BadRequestException("Invitation token is required");
        UUID userId = currentUser.id();
        User user = users.findById(userId).filter(User::isActive)
                .orElseThrow(() -> new ForbiddenException("User account is unavailable or inactive"));
        OrganizationInvitation invitation = invitations.findByTokenHash(hash(rawToken))
                .orElseThrow(() -> new BadRequestException("Invitation is invalid"));
        if (invitation.getStatus() != OrganizationInvitationStatus.PENDING) {
            throw new BadRequestException("Invitation has already been used or revoked");
        }
        if (!invitation.getExpiresAt().isAfter(Instant.now())) {
            invitation.setStatus(OrganizationInvitationStatus.EXPIRED);
            invitations.save(invitation);
            throw new BadRequestException("Invitation has expired");
        }
        if (!invitation.getEmail().equalsIgnoreCase(user.getEmail())) {
            throw new ForbiddenException("This invitation was issued to a different email address");
        }
        Organization organization = organizations.findById(invitation.getOrganizationId())
                .orElseThrow(() -> new BadRequestException("Organisation no longer exists"));
        if (organization.isSuspended()) {
            throw new ForbiddenException("Organisation is suspended");
        }

        OrganizationMember membership = members
                .findByOrganizationIdAndUserId(invitation.getOrganizationId(), userId)
                .orElseGet(() -> {
                    OrganizationMember created = new OrganizationMember();
                    created.setOrganizationId(invitation.getOrganizationId());
                    created.setUserId(userId);
                    return created;
                });
        boolean newMembership = membership.getId() == null;
        membership.setRole(invitation.getRole());
        membership.setStatus(MembershipStatus.ACTIVE);
        if (newMembership || membership.getJoinedAt() == null) membership.setJoinedAt(Instant.now());
        membership = members.save(membership);

        invitation.setStatus(OrganizationInvitationStatus.ACCEPTED);
        invitation.setAcceptedAt(Instant.now());
        invitation.setAcceptedByUserId(userId);
        invitations.save(invitation);

        if (user.getOrganizationId() == null) {
            user.setOrganizationId(invitation.getOrganizationId());
            users.save(user);
        }
        audit.recordForOrganization(invitation.getOrganizationId(), userId, "ORGANIZATION_INVITATION_ACCEPTED",
                "ORGANIZATION_INVITATION", invitation.getId(), "role=" + invitation.getRole().name());
        notifications.create(invitation.getInvitedBy(), invitation.getOrganizationId(), "Invitation accepted",
                user.getName() + " accepted the invitation to join the organisation.",
                "ORGANIZATION_INVITATION", "ORGANIZATION", invitation.getOrganizationId());
        return new OrganizationDtos.InvitationAcceptanceResponse(invitation.getOrganizationId(), membership.getId(),
                membership.getRole(), membership.getStatus());
    }

    private OrganizationDtos.InvitationResponse toResponse(OrganizationInvitation invitation) {
        return new OrganizationDtos.InvitationResponse(invitation.getId(), invitation.getOrganizationId(),
                invitation.getEmail(), invitation.getRole(), invitation.getStatus(), invitation.getExpiresAt(),
                invitation.getAcceptedAt(), invitation.getCreatedAt());
    }

    private String hash(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to hash invitation token", ex);
        }
    }
}
