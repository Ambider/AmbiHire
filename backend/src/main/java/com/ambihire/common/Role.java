package com.ambihire.common;

/**
 * Platform-level account role.
 *
 * <p>Organisation membership roles live in {@code organization_members.role} and are the
 * authority for organisation-scoped authorization. This field only describes the primary
 * account type and is never trusted on its own for tenant access.</p>
 *
 * <p>{@code RECRUITER} was removed from the product model. Existing database rows and
 * in-flight JWTs are mapped to {@link #HIRING_MANAGER}.</p>
 */
public enum Role {
    CANDIDATE,
    HIRING_MANAGER,
    OWNER,
    ADMIN,
    SUPER_ADMIN;

    /** Role that may be granted through organisation membership. */
    public static boolean isOrganizationRole(Role role) {
        return role == OWNER || role == ADMIN || role == HIRING_MANAGER;
    }
}
