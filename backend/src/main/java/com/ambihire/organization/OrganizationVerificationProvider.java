package com.ambihire.organization;

import java.util.Optional;

/**
 * Provider-independent business registry contract. Implementations may integrate with official
 * company registries (for example MCA for India) when access is available. A missing provider
 * must never be treated as a successful match.
 */
public interface OrganizationVerificationProvider {
    String name();

    /** Whether the provider is configured with credentials/endpoint. */
    boolean configured();

    /** Looks up a business registration. Returns empty when not found or not configured. */
    Optional<BusinessRegistryRecord> lookup(String registrationNumber, String countryCode);

    record BusinessRegistryRecord(String legalName, String registrationNumber, String status,
                                  String countryCode, String source) {
    }
}
