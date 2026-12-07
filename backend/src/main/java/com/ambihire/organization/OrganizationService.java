package com.ambihire.organization;

import com.ambihire.audit.AuditLogRepository;
import com.ambihire.audit.AuditService;
import com.ambihire.common.ConflictException;
import com.ambihire.common.ResourceNotFoundException;
import com.ambihire.common.Role;
import com.ambihire.identity.User;
import com.ambihire.identity.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.Locale;
import java.util.UUID;

@Service
public class OrganizationService {
    private final OrganizationRepository organizations;
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final AuditService audit;

    public OrganizationService(OrganizationRepository organizations, UserRepository users,
                               PasswordEncoder passwordEncoder, AuditService audit) {
        this.organizations = organizations; this.users = users; this.passwordEncoder = passwordEncoder; this.audit = audit;
    }

    @Transactional
    public OrganizationDtos.OrganizationResponse create(OrganizationDtos.CreateOrganizationRequest request) {
        String slug = request.slug().trim().toLowerCase(Locale.ROOT);
        if (!slug.matches("[a-z0-9]+(?:-[a-z0-9]+)*")) throw new IllegalArgumentException("Slug must contain lowercase letters, numbers and hyphens only");
        if (organizations.existsBySlug(slug)) throw new ConflictException("Organization slug is already in use");
        Organization org = new Organization();
        org.setName(request.name().trim()); org.setSlug(slug);
        org.setPlan(request.plan() == null ? "STARTER" : request.plan().toUpperCase());
        org = organizations.save(org);
        audit.record("ORGANIZATION_CREATED", "ORGANIZATION", org.getId(), org.getName());
        return toResponse(org);
    }

    @Transactional(readOnly = true)
    public Page<OrganizationDtos.OrganizationResponse> list(int page, int size) {
        return organizations.findAll(PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "createdAt")))
                .map(this::toResponse);
    }

    @Transactional
    public IdentityStaffResponse createStaff(UUID organizationId, OrganizationDtos.CreateStaffRequest request) {
        Organization org = organizations.findById(organizationId)
                .filter(Organization::isActive).orElseThrow(() -> new ResourceNotFoundException("Organization not found"));
        if (users.existsByEmailIgnoreCase(request.email())) throw new ConflictException("Email is already registered");
        Role role;
        try { role = Role.valueOf(request.role().toUpperCase()); }
        catch (IllegalArgumentException ex) { throw new IllegalArgumentException("Role must be RECRUITER or HIRING_MANAGER"); }
        if (role != Role.RECRUITER && role != Role.HIRING_MANAGER) throw new IllegalArgumentException("Only RECRUITER and HIRING_MANAGER staff can be provisioned here");
        User user = new User();
        user.setName(request.name().trim()); user.setEmail(request.email().trim().toLowerCase());
        user.setPasswordHash(passwordEncoder.encode(request.temporaryPassword())); user.setRole(role);
        user.setOrganizationId(org.getId()); user.setActive(true);
        user = users.save(user);
        audit.record("STAFF_USER_CREATED", "USER", user.getId(), role.name() + " in " + org.getSlug());
        return new IdentityStaffResponse(user.getId(), user.getName(), user.getEmail(), role.name(), org.getId());
    }

    private OrganizationDtos.OrganizationResponse toResponse(Organization o) {
        return new OrganizationDtos.OrganizationResponse(o.getId(), o.getName(), o.getSlug(), o.getPlan(), o.isActive(), o.getCreatedAt());
    }

    public record IdentityStaffResponse(UUID id, String name, String email, String role, UUID organizationId) {}
}
