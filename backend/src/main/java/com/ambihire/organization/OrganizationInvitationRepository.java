package com.ambihire.organization;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface OrganizationInvitationRepository extends JpaRepository<OrganizationInvitation, UUID> {
    Optional<OrganizationInvitation> findByTokenHash(String tokenHash);
    Optional<OrganizationInvitation> findByIdAndOrganizationId(UUID id, UUID organizationId);
    Page<OrganizationInvitation> findByOrganizationIdOrderByCreatedAtDesc(UUID organizationId, Pageable pageable);
    boolean existsByOrganizationIdAndEmailIgnoreCaseAndStatus(UUID organizationId, String email, OrganizationInvitationStatus status);
    List<OrganizationInvitation> findByOrganizationIdAndEmailIgnoreCaseAndStatus(UUID organizationId, String email, OrganizationInvitationStatus status);
}
