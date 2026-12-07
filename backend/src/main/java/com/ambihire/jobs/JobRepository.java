package com.ambihire.jobs;

import com.ambihire.common.JobStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface JobRepository extends JpaRepository<Job, UUID> {
    Page<Job> findByOrganizationIdAndDeletedFalse(UUID organizationId, Pageable pageable);
    Page<Job> findByOrganizationIdAndStatusAndDeletedFalse(UUID organizationId, JobStatus status, Pageable pageable);
    Page<Job> findByStatusAndDeletedFalse(JobStatus status, Pageable pageable);
    long countByOrganizationIdAndStatusAndDeletedFalse(UUID organizationId, JobStatus status);
    long countByStatusAndDeletedFalse(JobStatus status);
}
