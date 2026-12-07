package com.ambihire.security;

import com.ambihire.common.ForbiddenException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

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

    public UUID id() { return UUID.fromString(jwt().getSubject()); }
    public Optional<UUID> organizationId() {
        String value = jwt().getClaimAsString("organizationId");
        return value == null || value.isBlank() ? Optional.empty() : Optional.of(UUID.fromString(value));
    }
    public UUID requireOrganizationId() {
        return organizationId().orElseThrow(() -> new ForbiddenException("This action requires an organization account"));
    }
    public String email() { return jwt().getClaimAsString("email"); }
    public boolean hasRole(String role) {
        var roles = jwt().getClaimAsStringList("roles");
        return roles != null && roles.contains(role);
    }
}
