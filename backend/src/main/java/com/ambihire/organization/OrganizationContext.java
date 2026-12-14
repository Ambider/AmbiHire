package com.ambihire.organization;

import java.util.EnumSet;
import java.util.Set;
import java.util.UUID;

/**
 * Resolved, revalidated organisation context for the current request.
 * Never construct this from frontend input without going through {@link OrganizationAccessService}.
 */
public record OrganizationContext(UUID organizationId,
                                  UUID userId,
                                  OrganizationRole role,
                                  Organization organization,
                                  boolean platformAdmin) {

    public Set<OrganizationPermission> permissions() {
        return platformAdmin ? EnumSet.allOf(OrganizationPermission.class) : role.permissions();
    }

    public boolean allows(OrganizationPermission permission) {
        return platformAdmin || role.allows(permission);
    }

    public boolean isOwner() {
        return role == OrganizationRole.OWNER;
    }
}
