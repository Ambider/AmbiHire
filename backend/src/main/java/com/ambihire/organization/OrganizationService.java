package com.ambihire.organization;

import com.ambihire.audit.AuditService;
import com.ambihire.common.BadRequestException;
import com.ambihire.common.ConflictException;
import com.ambihire.common.ForbiddenException;
import com.ambihire.common.ResourceNotFoundException;
import com.ambihire.common.Role;
import com.ambihire.identity.AuthService;
import com.ambihire.identity.User;
import com.ambihire.identity.UserRepository;
import com.ambihire.notifications.NotificationService;
import com.ambihire.security.CurrentUser;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
@Slf4j
public class OrganizationService {
    private final OrganizationRepository organizations;
    private final OrganizationMemberRepository members;
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final OrganizationAccessService access;
    private final OrganizationOtpService otpService;
    private final OrganizationVerificationService verificationService;
    private final AuthService authService;
    private final NotificationService notifications;
    private final AuditService audit;
    private final CurrentUser currentUser;

    public OrganizationService(OrganizationRepository organizations, OrganizationMemberRepository members,
                               UserRepository users, PasswordEncoder passwordEncoder, OrganizationAccessService access,
                               OrganizationOtpService otpService, OrganizationVerificationService verificationService,
                               AuthService authService, NotificationService notifications, AuditService audit,
                               CurrentUser currentUser) {
        this.organizations = organizations;
        this.members = members;
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.access = access;
        this.otpService = otpService;
        this.verificationService = verificationService;
        this.authService = authService;
        this.notifications = notifications;
        this.audit = audit;
        this.currentUser = currentUser;
    }

    // ---------------------------------------------------------------- registration

    /**
     * Organisation self-registration. The first user becomes OWNER in a new membership.
     * The organisation is never verified by this endpoint; a business email OTP is sent.
     */

    @Transactional
    public OrganizationDtos.RegistrationResponse register(
            OrganizationDtos.RegisterOrganizationRequest request
    ) {
        String slug = normaliseSlug(request.slug());

        if (organizations.existsBySlug(slug)) {
            throw new ConflictException("Organisation slug is already in use");
        }

        String officialEmail = request.officialEmail() == null
                ? null
                : request.officialEmail().trim().toLowerCase(Locale.ROOT);

        if (officialEmail != null
                && organizations.existsByOfficialEmailIgnoreCase(officialEmail)) {
            throw new ConflictException(
                    "This official email is already registered to another organisation"
            );
        }

        String registrationNumber = trimToNull(request.registrationNumber());

        if (registrationNumber != null
                && organizations.existsByRegistrationNumberIgnoreCase(registrationNumber)) {
            throw new ConflictException(
                    "This registration number is already linked to another organisation"
            );
        }

        User owner = resolveOrCreateOwner(request, slug);

        Organization organization = new Organization();

        organization.setName(request.name().trim());
        organization.setSlug(slug);
        organization.setPlan("STARTER");
        organization.setActive(true);
        organization.setOfficialEmail(officialEmail);
        organization.setWebsite(trimToNull(request.website()));
        organization.setIndustry(trimToNull(request.industry()));
        organization.setCompanySize(trimToNull(request.companySize()));
        organization.setDescription(trimToNull(request.description()));
        organization.setRegistrationNumber(registrationNumber);
        organization.setLogoUrl(trimToNull(request.logoUrl()));
        organization.setVerificationStatus(VerificationStatus.PENDING);
        organization.setEmailVerificationStatus(EmailVerificationStatus.PENDING);


        organization = organizations.saveAndFlush(organization);

        UUID organizationId = organization.getId();

        if (organizationId == null) {
            throw new IllegalStateException(
                    "Organization ID generation failed"
            );
        }

        boolean organizationExists = organizations.existsById(organizationId);

        if (!organizationExists) {
            throw new IllegalStateException(
                    "Organization was not persisted: " + organizationId
            );
        }

        OrganizationMember membership = new OrganizationMember();

        membership.setOrganizationId(organizationId);
        membership.setUserId(owner.getId());
        membership.setRole(OrganizationRole.OWNER);
        membership.setStatus(MembershipStatus.ACTIVE);
        membership.setJoinedAt(Instant.now());

        membership = members.save(membership);

        owner.setOrganizationId(organizationId);
        owner = users.save(owner);

        audit.recordForOrganization(
                organizationId,
                owner.getId(),
                "ORGANIZATION_REGISTERED",
                "ORGANIZATION",
                organizationId,
                "slug=" + slug
        );

        otpService.sendRegistrationOtp(
                organization,
                owner.getId()
        );

        OrganizationDtos.VerificationStatusResponse verification =
                new OrganizationDtos.VerificationStatusResponse(
                        organizationId,
                        organization.getVerificationStatus(),
                        organization.getEmailVerificationStatus(),
                        null,
                        false,
                        null,
                        RiskLevel.UNKNOWN,
                        null,
                        null,
                        null,
                        null
                );

        return new OrganizationDtos.RegistrationResponse(
                toResponse(organization),
                toMemberResponse(membership, owner),
                verification
        );
    }


    private User resolveOrCreateOwner(OrganizationDtos.RegisterOrganizationRequest request, String slug) {
        UUID currentId = currentUser.optionalId().orElse(null);
        if (currentId != null) {
            return users.findById(currentId).filter(User::isActive)
                    .orElseThrow(() -> new ForbiddenException("User account is unavailable or inactive"));
        }
        if (isBlank(request.ownerName()) || isBlank(request.ownerEmail()) || isBlank(request.ownerPassword())) {
            throw new BadRequestException("ownerName, ownerEmail and ownerPassword are required when registering without a session");
        }
        String email = request.ownerEmail().trim().toLowerCase(Locale.ROOT);
        if (users.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("An account with this email already exists. Sign in to create an organisation.");
        }
        if (request.ownerPassword().length() < 10 || request.ownerPassword().length() > 72) {
            throw new BadRequestException("Password must be between 10 and 72 characters");
        }
        User owner = new User();
        owner.setName(request.ownerName().trim());
        owner.setEmail(email);
        owner.setPasswordHash(passwordEncoder.encode(request.ownerPassword()));
        owner.setRole(Role.OWNER);
        owner.setActive(true);
        owner = users.save(owner);
        audit.recordForOrganization(null, owner.getId(), "ORGANIZATION_OWNER_ACCOUNT_CREATED", "USER",
                owner.getId(), "slug=" + slug);
        return owner;
    }

    // ---------------------------------------------------------------- legacy Super Admin APIs

    @Transactional
    public OrganizationDtos.OrganizationResponse create(OrganizationDtos.CreateOrganizationRequest request) {
        String slug = normaliseSlug(request.slug());
        if (organizations.existsBySlug(slug)) throw new ConflictException("Organization slug is already in use");
        Organization org = new Organization();
        org.setName(request.name().trim());
        org.setSlug(slug);
        org.setPlan(request.plan() == null ? "STARTER" : request.plan().toUpperCase(Locale.ROOT));
        // Platform-provisioned organisations are still explicitly verified by the platform admin.
        org.setVerificationStatus(VerificationStatus.PENDING);
        org = organizations.save(org);
        audit.recordForOrganization(org.getId(), currentUser.optionalId().orElse(null),
                "ORGANIZATION_CREATED", "ORGANIZATION", org.getId(), org.getName());
        return toResponse(org);
    }

    @Transactional(readOnly = true)
    public Page<OrganizationDtos.OrganizationResponse> list(int page, int size) {
        return organizations.findAll(PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "createdAt")))
                .map(this::toResponse);
    }

    @Transactional
    public IdentityStaffResponse createStaff(UUID organizationId, OrganizationDtos.CreateStaffRequest request) {
        access.requirePlatformAdmin();
        Organization org = organizations.findById(organizationId)
                .filter(Organization::isActive).orElseThrow(() -> new ResourceNotFoundException("Organization not found"));
        if (users.existsByEmailIgnoreCase(request.email())) throw new ConflictException("Email is already registered");
        Role role;
        try { role = Role.valueOf(request.role().trim().toUpperCase(Locale.ROOT)); }
        catch (IllegalArgumentException ex) {
            throw new BadRequestException("Role must be OWNER, ADMIN or HIRING_MANAGER");
        }
        if (!Role.isOrganizationRole(role)) {
            throw new BadRequestException("Only OWNER, ADMIN and HIRING_MANAGER memberships can be provisioned");
        }
        User user = new User();
        user.setName(request.name().trim());
        user.setEmail(request.email().trim().toLowerCase(Locale.ROOT));
        user.setPasswordHash(passwordEncoder.encode(request.temporaryPassword()));
        user.setRole(role);
        user.setOrganizationId(org.getId());
        user.setActive(true);
        user = users.save(user);

        OrganizationMember membership = new OrganizationMember();
        membership.setOrganizationId(org.getId());
        membership.setUserId(user.getId());
        membership.setRole(OrganizationRole.valueOf(role.name()));
        membership.setStatus(MembershipStatus.ACTIVE);
        membership.setJoinedAt(Instant.now());
        members.save(membership);

        audit.recordForOrganization(org.getId(), currentUser.optionalId().orElse(null),
                "STAFF_USER_CREATED", "USER", user.getId(), role.name() + " in " + org.getSlug());
        return new IdentityStaffResponse(user.getId(), user.getName(), user.getEmail(), role.name(), org.getId());
    }

    // ---------------------------------------------------------------- self-service

    @Transactional(readOnly = true)
    public List<OrganizationDtos.MyOrganizationResponse> mine() {
        return access.activeMemberships(currentUser.id()).stream()
                .map(m -> organizations.findById(m.getOrganizationId())
                        .map(o -> new OrganizationDtos.MyOrganizationResponse(o.getId(), o.getName(), o.getSlug(),
                                m.getRole(), o.getVerificationStatus(), o.isActive()))
                        .orElse(null))
                .filter(java.util.Objects::nonNull)
                .toList();
    }

    @Transactional(readOnly = true)
    public OrganizationDtos.OrganizationResponse get(UUID organizationId) {
        OrganizationContext context = access.requireMember(organizationId);
        return toResponse(context.organization());
    }

    @Transactional
    public OrganizationDtos.OrganizationResponse update(UUID organizationId,
                                                        OrganizationDtos.UpdateOrganizationRequest request) {
        OrganizationContext context = access.requireAccess(organizationId, OrganizationPermission.ORGANIZATION_UPDATE);
        Organization organization = context.organization();
        if (request.officialEmail() != null) {
            String email = request.officialEmail().trim().toLowerCase(Locale.ROOT);
            if (!email.equalsIgnoreCase(organization.getOfficialEmail())
                    && organizations.existsByOfficialEmailIgnoreCase(email)) {
                throw new ConflictException("This official email is already registered to another organisation");
            }
            if (!email.equalsIgnoreCase(organization.getOfficialEmail())) {
                // Changing the business email invalidates prior ownership evidence.
                organization.setEmailVerificationStatus(EmailVerificationStatus.PENDING);
                organization.setEmailVerifiedAt(null);
            }
            organization.setOfficialEmail(email);
        }
        if (request.registrationNumber() != null) {
            String registrationNumber = trimToNull(request.registrationNumber());
            if (registrationNumber != null) {
                organizations.findByRegistrationNumberIgnoreCase(registrationNumber)
                        .filter(other -> !other.getId().equals(organizationId))
                        .ifPresent(other -> { throw new ConflictException("This registration number is already linked to another organisation"); });
            }
            organization.setRegistrationNumber(registrationNumber);
        }
        if (request.name() != null) organization.setName(request.name().trim());
        if (request.website() != null) {
            String website = trimToNull(request.website());
            if (!java.util.Objects.equals(website, organization.getWebsite())) {
                organization.setDomainVerified(false);
                organization.setDomainVerifiedAt(null);
                organization.setDomainVerificationTokenHash(null);
            }
            organization.setWebsite(website);
        }
        if (request.industry() != null) organization.setIndustry(trimToNull(request.industry()));
        if (request.companySize() != null) organization.setCompanySize(trimToNull(request.companySize()));
        if (request.description() != null) organization.setDescription(trimToNull(request.description()));
        if (request.logoUrl() != null) organization.setLogoUrl(trimToNull(request.logoUrl()));
        organization = organizations.save(organization);
        audit.recordForOrganization(organizationId, context.userId(), "ORGANIZATION_UPDATED",
                "ORGANIZATION", organizationId, organization.getName());
        return toResponse(organization);
    }

    @Transactional
    public OrganizationDtos.ActivationResponse activate(UUID organizationId) {
        AuthService.IssuedToken token = authService.activateOrganization(currentUser.id(), organizationId);
        OrganizationContext context = access.requireMember(organizationId);
        return new OrganizationDtos.ActivationResponse(token.accessToken(), token.expiresIn(),
                organizationId, context.role());
    }

    // ---------------------------------------------------------------- members

    @Transactional(readOnly = true)
    public List<OrganizationDtos.MemberResponse> members(UUID organizationId) {
        OrganizationContext context = access.requireAccess(organizationId, OrganizationPermission.MEMBER_READ);
        return members.findByOrganizationIdOrderByCreatedAtAsc(organizationId).stream()
                .map(m -> toMemberResponse(m, users.findById(m.getUserId()).orElse(null)))
                .toList();
    }

    @Transactional
    public OrganizationDtos.MemberResponse updateMember(UUID organizationId, UUID memberId,
                                                        OrganizationDtos.UpdateMemberRequest request) {
        OrganizationContext context = access.requireAccess(organizationId, OrganizationPermission.MEMBER_MANAGE);
        OrganizationMember target = members.findById(memberId)
                .filter(m -> m.getOrganizationId().equals(organizationId))
                .orElseThrow(() -> new ResourceNotFoundException("Membership not found"));
        if (target.getUserId().equals(context.userId())) {
            throw new BadRequestException("You cannot change your own membership. Another owner must do it.");
        }
        if (request.role() != null && request.role() != target.getRole()) {
            assertCanManageRole(context.role(), target.getRole(), request.role(), organizationId);
            if (target.getRole() == OrganizationRole.OWNER && request.role() != OrganizationRole.OWNER) {
                assertNotLastOwner(organizationId);
            }
            target.setRole(request.role());
        }
        if (request.status() != null) {
            if (request.status() == MembershipStatus.ACTIVE) {
                requireRoleAtLeastAdmin(context.role());
            } else if (request.status() == MembershipStatus.SUSPENDED || request.status() == MembershipStatus.REMOVED) {
                requireRoleAtLeastAdmin(context.role());
                if (target.getRole() == OrganizationRole.OWNER) assertNotLastOwner(organizationId);
            }
            target.setStatus(request.status());
        }
        target = members.save(target);
        User user = users.findById(target.getUserId()).orElse(null);
        if (user != null) {
            notifications.create(user.getId(), organizationId, "Organisation membership updated",
                    "Your role is now " + target.getRole().name() + " (" + target.getStatus().name() + ").",
                    "ORGANIZATION_MEMBERSHIP", "ORGANIZATION", organizationId);
        }
        audit.recordForOrganization(organizationId, context.userId(), "ORGANIZATION_MEMBER_UPDATED",
                "ORGANIZATION_MEMBER", target.getId(),
                "role=" + target.getRole().name() + "; status=" + target.getStatus().name());
        return toMemberResponse(target, user);
    }

    @Transactional
    public void removeMember(UUID organizationId, UUID memberId) {
        OrganizationContext context = access.requireAccess(organizationId, OrganizationPermission.MEMBER_MANAGE);
        OrganizationMember target = members.findById(memberId)
                .filter(m -> m.getOrganizationId().equals(organizationId))
                .orElseThrow(() -> new ResourceNotFoundException("Membership not found"));
        if (target.getUserId().equals(context.userId())) {
            throw new BadRequestException("You cannot remove your own membership");
        }
        if (context.role() == OrganizationRole.ADMIN
                && (target.getRole() == OrganizationRole.ADMIN || target.getRole() == OrganizationRole.OWNER)) {
            throw new ForbiddenException("Only an owner can remove an admin or owner");
        }
        if (target.getRole() == OrganizationRole.OWNER) assertNotLastOwner(organizationId);
        target.setStatus(MembershipStatus.REMOVED);
        members.save(target);
        users.findById(target.getUserId()).ifPresent(user ->
                notifications.create(user.getId(), organizationId, "Organisation membership removed",
                        "You are no longer a member of this organisation.", "ORGANIZATION_MEMBERSHIP",
                        "ORGANIZATION", organizationId));
        audit.recordForOrganization(organizationId, context.userId(), "ORGANIZATION_MEMBER_REMOVED",
                "ORGANIZATION_MEMBER", target.getId(), "userId=" + target.getUserId());
    }

    private void assertCanManageRole(OrganizationRole actorRole, OrganizationRole currentRole,
                                     OrganizationRole newRole, UUID organizationId) {
        if (actorRole == OrganizationRole.OWNER) {
            assertNotLastOwnerIfDemoting(organizationId, currentRole, newRole);
            return;
        }
        if (actorRole != OrganizationRole.ADMIN) {
            throw new ForbiddenException("You cannot manage organisation member roles");
        }
        if (currentRole != OrganizationRole.HIRING_MANAGER || newRole != OrganizationRole.HIRING_MANAGER) {
            throw new ForbiddenException("Only an owner can manage admin or owner roles");
        }
    }

    private void assertNotLastOwnerIfDemoting(UUID organizationId, OrganizationRole currentRole, OrganizationRole newRole) {
        if (currentRole == OrganizationRole.OWNER && newRole != OrganizationRole.OWNER) {
            assertNotLastOwner(organizationId);
        }
    }

    private void assertNotLastOwner(UUID organizationId) {
        long owners = members.countByOrganizationIdAndRoleAndStatus(organizationId,
                OrganizationRole.OWNER, MembershipStatus.ACTIVE);
        if (owners <= 1) throw new BadRequestException("An organisation must keep at least one active owner");
    }

    private void requireRoleAtLeastAdmin(OrganizationRole role) {
        if (role != OrganizationRole.OWNER && role != OrganizationRole.ADMIN) {
            throw new ForbiddenException("Only organisation owners and admins can manage members");
        }
    }

    // ---------------------------------------------------------------- mapping

    public OrganizationDtos.OrganizationResponse toResponse(Organization o) {
        return new OrganizationDtos.OrganizationResponse(o.getId(), o.getName(), o.getSlug(), o.getPlan(), o.isActive(),
                o.getOfficialEmail(), o.getWebsite(), o.getIndustry(), o.getCompanySize(), o.getDescription(),
                o.getRegistrationNumber(), o.getLogoUrl(), o.getVerificationStatus(), o.getEmailVerificationStatus(),
                o.isDomainVerified(), o.getRiskLevel(), o.getCreatedAt());
    }

    private OrganizationDtos.MemberResponse toMemberResponse(OrganizationMember member, User user) {
        return new OrganizationDtos.MemberResponse(member.getId(), member.getUserId(),
                user == null ? null : user.getName(), user == null ? null : user.getEmail(),
                member.getRole(), member.getStatus(), member.getJoinedAt(), member.getCreatedAt());
    }

    private String normaliseSlug(String slug) {
        if (slug == null || slug.isBlank()) throw new BadRequestException("Organisation slug is required");
        String normalised = slug.trim().toLowerCase(Locale.ROOT);
        if (!normalised.matches("[a-z0-9]+(?:-[a-z0-9]+)*")) {
            throw new BadRequestException("Slug must contain lowercase letters, numbers and hyphens only");
        }
        if (normalised.length() > 100) throw new BadRequestException("Slug must be 100 characters or fewer");
        return normalised;
    }

    private boolean isBlank(String value) { return value == null || value.isBlank(); }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    public record IdentityStaffResponse(UUID id, String name, String email, String role, UUID organizationId) {}
}
