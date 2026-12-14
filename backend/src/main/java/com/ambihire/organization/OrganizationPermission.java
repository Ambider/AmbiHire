package com.ambihire.organization;

/** Fine-grained organisation permission evaluated by the access service. */
public enum OrganizationPermission {
    ORGANIZATION_READ,
    ORGANIZATION_UPDATE,
    ORGANIZATION_VERIFY,
    MEMBER_READ,
    MEMBER_MANAGE,
    INVITATION_MANAGE,
    JOB_READ,
    JOB_MANAGE,
    JOB_ASSIGN,
    CANDIDATE_DISCOVER,
    CANDIDATE_SHORTLIST,
    CANDIDATE_CONTACT
}
