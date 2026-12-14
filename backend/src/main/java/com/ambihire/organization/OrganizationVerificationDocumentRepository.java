package com.ambihire.organization;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface OrganizationVerificationDocumentRepository extends JpaRepository<OrganizationVerificationDocument, UUID> {
    List<OrganizationVerificationDocument> findByOrganizationIdOrderByCreatedAtDesc(UUID organizationId);
}
