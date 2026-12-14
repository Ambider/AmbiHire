package com.ambihire.organization;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface OrganizationVerificationRepository extends JpaRepository<OrganizationVerification, UUID> {
    Page<OrganizationVerification> findByOrganizationIdOrderByCreatedAtDesc(UUID organizationId, Pageable pageable);
    Page<OrganizationVerification> findByStatusOrderByCreatedAtDesc(VerificationStatus status, Pageable pageable);
    Optional<OrganizationVerification> findFirstByOrganizationIdOrderByCreatedAtDesc(UUID organizationId);
}
