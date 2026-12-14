package com.ambihire.organization;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface OrganizationEmailOtpRepository extends JpaRepository<OrganizationEmailOtp, UUID> {
    Optional<OrganizationEmailOtp> findFirstByOrganizationIdAndConsumedAtIsNullOrderByCreatedAtDesc(UUID organizationId);
    Optional<OrganizationEmailOtp> findFirstByOrganizationIdOrderByCreatedAtDesc(UUID organizationId);
    long countByOrganizationIdAndCreatedAtAfter(UUID organizationId, Instant after);
}
