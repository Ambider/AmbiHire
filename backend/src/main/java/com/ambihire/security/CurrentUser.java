package com.ambihire.security;

import com.ambihire.common.ForbiddenException;
import com.ambihire.organization.OrganizationRole;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Component
public class CurrentUser {
    private Jwt jwt() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof Jwt jwt)) {
            throw new ForbiddenException("Authenticated user context is unavailable");
        }
        return jwt;
    }

    private Optional<Jwt> optionalJwt() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof Jwt jwt)) return Optional.empty();
        return Optional.of(jwt);
    }

    public UUID id() { return UUID.fromString(jwt().getSubject()); }

    public Optional<UUID> optionalId() { return optionalJwt().map(jwt -> UUID.fromString(jwt.getSubject())); }

    public Optional<UUID> organizationId() {
        return optionalJwt().flatMap(jwt -> {
            String value = jwt.getClaimAsString("organizationId");
            return value == null || value.isBlank() ? Optional.empty() : Optional.of(UUID.fromString(value));
        });
    }

    public UUID requireOrganizationId() {
        return organizationId().orElseThrow(() -> new ForbiddenException("This action requires an organization account"));
    }

    /** Active organisation role carried by the token. Authoritative revalidation still happens in the access service. */
    public Optional<OrganizationRole> organizationRole() {
        return optionalJwt().flatMap(jwt -> {
            String value = jwt.getClaimAsString("orgRole");
            if (value == null || value.isBlank()) return Optional.empty();
            try {
                return Optional.of(OrganizationRole.valueOf(value));
            } catch (IllegalArgumentException ex) {
                return Optional.empty();
            }
        });
    }

    public String email() { return jwt().getClaimAsString("email"); }

    public List<String> roles() {
        List<String> roles = optionalJwt().map(jwt -> jwt.getClaimAsStringList("roles")).orElse(null);
        if (roles == null) return List.of();
        // Legacy compatibility for access tokens issued before the role migration.
        return roles.stream()
                .map(role -> "RECRUITER".equals(role) ? "HIRING_MANAGER" : role)
                .filter(role -> role != null && !role.isBlank())
                .distinct()
                .toList();
    }

    public boolean hasRole(String role) {
        return roles().contains(role);
    }

    public boolean hasAnyRole(String... roles) {
        List<String> granted = roles();
        for (String role : roles) if (granted.contains(role)) return true;
        return false;
    }

    public boolean isPlatformAdmin() {
        return hasRole("SUPER_ADMIN");
    }

    /** Recruitment-side role check used by shared modules (no RECRUITER role exists any more). */
    public boolean isRecruitmentStaff() {
        return hasAnyRole("OWNER", "ADMIN", "HIRING_MANAGER", "SUPER_ADMIN");
    }
}
