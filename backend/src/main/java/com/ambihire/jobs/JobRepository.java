package com.ambihire.jobs;

import com.ambihire.common.JobStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.UUID;

public interface JobRepository extends JpaRepository<Job, UUID> {
    Page<Job> findByOrganizationIdAndDeletedFalse(UUID organizationId, Pageable pageable);
    Page<Job> findByOrganizationIdAndStatusAndDeletedFalse(UUID organizationId, JobStatus status, Pageable pageable);
    Page<Job> findByStatusAndDeletedFalse(JobStatus status, Pageable pageable);
    long countByOrganizationIdAndStatusAndDeletedFalse(UUID organizationId, JobStatus status);
    long countByStatusAndDeletedFalse(JobStatus status);
    java.util.Optional<Job> findByIdAndDeletedFalse(UUID id);
    java.util.List<Job> findByDeletedFalseAndStatusIn(java.util.Collection<JobStatus> statuses);

    /** Jobs a hiring manager may see: created by them or explicitly assigned to them. */
    @Query("""
            select j from Job j
            where j.organizationId = :organizationId and j.deleted = false
              and (j.createdBy = :userId or exists (
                    select a.id from JobAssignment a where a.jobId = j.id and a.userId = :userId))
            """)
    Page<Job> findAccessibleToMember(@Param("organizationId") UUID organizationId,
                                     @Param("userId") UUID userId,
                                     Pageable pageable);

    /** Public job board: only OPEN jobs from active, verified organisations. */
    @Query("""
            select j from Job j
            where j.status = :status and j.deleted = false
              and exists (select o.id from Organization o
                          where o.id = j.organizationId
                            and o.active = true
                            and o.verificationStatus = :verificationStatus)
            """)
    Page<Job> findPubliclyVisible(@Param("status") JobStatus status,
                                  @Param("verificationStatus") com.ambihire.organization.VerificationStatus verificationStatus,
                                  Pageable pageable);
}
