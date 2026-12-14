package com.ambihire.organization;

/** Organisation verification state. Independent from email verification. */
public enum VerificationStatus {
    PENDING,
    UNDER_REVIEW,
    VERIFIED,
    REJECTED,
    SUSPENDED
}
