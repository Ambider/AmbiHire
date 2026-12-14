package com.ambihire.organization;

import java.util.List;

/**
 * Deterministic business-domain comparison. This is evidence, not a legitimacy verdict.
 */
public record DomainAssessment(String emailDomain, String websiteDomain, DomainRelation relation,
                               List<String> notes) {

    public enum DomainRelation {
        EXACT,
        SUBDOMAIN,
        MISMATCH,
        PUBLIC_EMAIL,
        MISSING_WEBSITE,
        INVALID,
        LOOKALIKE
    }

    public boolean sameBusinessDomain() {
        return relation == DomainRelation.EXACT || relation == DomainRelation.SUBDOMAIN;
    }
}
