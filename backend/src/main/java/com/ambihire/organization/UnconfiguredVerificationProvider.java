package com.ambihire.organization;

import org.springframework.stereotype.Component;

import java.util.Optional;

/**
 * Default provider used when no registry integration is configured. It explicitly reports that no
 * external verification happened, so the evaluator can mark the case for manual review rather than
 * pretending a business was verified.
 */
@Component
public class UnconfiguredVerificationProvider implements OrganizationVerificationProvider {
    @Override
    public String name() {
        return "unconfigured";
    }

    @Override
    public boolean configured() {
        return false;
    }

    @Override
    public Optional<BusinessRegistryRecord> lookup(String registrationNumber, String countryCode) {
        return Optional.empty();
    }
}
