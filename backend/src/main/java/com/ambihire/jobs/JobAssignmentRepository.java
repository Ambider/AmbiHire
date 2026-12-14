package com.ambihire.jobs;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface JobAssignmentRepository extends JpaRepository<JobAssignment, UUID> {
    List<JobAssignment> findByJobIdAndOrganizationIdOrderByCreatedAtAsc(UUID jobId, UUID organizationId);
    Optional<JobAssignment> findByJobIdAndUserId(UUID jobId, UUID userId);
    boolean existsByJobIdAndUserId(UUID jobId, UUID userId);
    void deleteByJobIdAndUserId(UUID jobId, UUID userId);
}
