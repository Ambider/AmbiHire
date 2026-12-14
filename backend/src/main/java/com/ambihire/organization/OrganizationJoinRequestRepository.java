package com.ambihire.organization;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface OrganizationJoinRequestRepository extends JpaRepository<OrganizationJoinRequest, UUID> {
    Page<OrganizationJoinRequest> findByOrganizationIdOrderByCreatedAtDesc(UUID organizationId, Pageable pageable);
    Page<OrganizationJoinRequest> findByOrganizationIdAndStatusOrderByCreatedAtDesc(UUID organizationId, JoinRequestStatus status, Pageable pageable);
    Page<OrganizationJoinRequest> findByUserIdOrderByCreatedAtDesc(UUID userId, Pageable pageable);
    Optional<OrganizationJoinRequest> findByIdAndOrganizationId(UUID id, UUID organizationId);
    Optional<OrganizationJoinRequest> findByOrganizationIdAndUserId(UUID organizationId, UUID userId);
}
