package com.ambihire.organization;

import java.util.EnumSet;
import java.util.Set;

/**
 * Role of a user inside one organisation. Stored in {@code organization_members.role}.
 * A user can hold a different role in each organisation they belong to.
 */
public enum OrganizationRole {
    OWNER,
    ADMIN,
    HIRING_MANAGER;

    public boolean allows(OrganizationPermission permission) {
        return permissions().contains(permission);
    }

    public Set<OrganizationPermission> permissions() {
        return switch (this) {
            case OWNER -> EnumSet.allOf(OrganizationPermission.class);
            case ADMIN -> EnumSet.of(
                    OrganizationPermission.ORGANIZATION_READ,
                    OrganizationPermission.ORGANIZATION_UPDATE,
                    OrganizationPermission.ORGANIZATION_VERIFY,
                    OrganizationPermission.MEMBER_READ,
                    OrganizationPermission.MEMBER_MANAGE,
                    OrganizationPermission.INVITATION_MANAGE,
                    OrganizationPermission.JOB_READ,
                    OrganizationPermission.JOB_MANAGE,
                    OrganizationPermission.JOB_ASSIGN,
                    OrganizationPermission.CANDIDATE_DISCOVER,
                    OrganizationPermission.CANDIDATE_SHORTLIST,
                    OrganizationPermission.CANDIDATE_CONTACT);
            case HIRING_MANAGER -> EnumSet.of(
                    OrganizationPermission.ORGANIZATION_READ,
                    OrganizationPermission.JOB_READ,
                    OrganizationPermission.JOB_MANAGE,
                    OrganizationPermission.CANDIDATE_DISCOVER,
                    OrganizationPermission.CANDIDATE_SHORTLIST,
                    OrganizationPermission.CANDIDATE_CONTACT);
        };
    }

    /** Role ranking used to prevent privilege escalation. */
    public int rank() {
        return switch (this) {
            case OWNER -> 3;
            case ADMIN -> 2;
            case HIRING_MANAGER -> 1;
        };
    }

    public boolean outranks(OrganizationRole other) {
        return rank() > other.rank();
    }
}
