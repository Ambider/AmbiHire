package com.ambihire.applications;

import com.ambihire.common.ApplicationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface ApplicationRepository extends JpaRepository<ApplicationRecord, UUID> {
    boolean existsByJobIdAndCandidateId(UUID jobId, UUID candidateId);
    boolean existsByCandidateIdAndOrganizationId(UUID candidateId, UUID organizationId);
    Page<ApplicationRecord> findByOrganizationId(UUID organizationId, Pageable pageable);
    Page<ApplicationRecord> findByOrganizationIdAndStatus(UUID organizationId, ApplicationStatus status, Pageable pageable);
    Page<ApplicationRecord> findByJobIdAndOrganizationId(UUID jobId, UUID organizationId, Pageable pageable);
    Page<ApplicationRecord> findByCandidateId(UUID candidateId, Pageable pageable);
    Page<ApplicationRecord> findByCandidateIdAndOrganizationId(UUID candidateId, UUID organizationId, Pageable pageable);
    Optional<ApplicationRecord> findByIdAndCandidateId(UUID id, UUID candidateId);
    Optional<ApplicationRecord> findByJobIdAndCandidateId(UUID jobId, UUID candidateId);
    long countByOrganizationId(UUID organizationId);
    long countByStatus(com.ambihire.common.ApplicationStatus status);
    Page<ApplicationRecord> findByJobId(UUID jobId, Pageable pageable);
    long countByOrganizationIdAndStatus(UUID organizationId, ApplicationStatus status);
}
