package com.ambihire.discovery;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface SavedCandidateRepository extends JpaRepository<SavedCandidate, UUID> {
    Optional<SavedCandidate> findByJobIdAndCandidateId(UUID jobId, UUID candidateId);
    Page<SavedCandidate> findByJobIdAndOrganizationId(UUID jobId, UUID organizationId, Pageable pageable);
    Page<SavedCandidate> findByJobIdAndOrganizationIdAndStage(UUID jobId, UUID organizationId, DiscoveryStage stage,
                                                              Pageable pageable);
    boolean existsByJobIdAndCandidateId(UUID jobId, UUID candidateId);
    void deleteByJobIdAndCandidateId(UUID jobId, UUID candidateId);
}
