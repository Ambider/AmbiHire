package com.ambihire.jobs;

import com.ambihire.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

/** Explicit hiring-manager assignment to a job. Job ownership stays with the organisation. */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "job_assignments", uniqueConstraints = {
        @UniqueConstraint(name = "uk_job_assignment_job_user", columnNames = {"job_id", "user_id"})
}, indexes = {
        @Index(name = "idx_job_assignments_job", columnList = "job_id"),
        @Index(name = "idx_job_assignments_user", columnList = "user_id")
})
public class JobAssignment extends BaseEntity {
    @Column(name = "organization_id", nullable = false) private UUID organizationId;
    @Column(name = "job_id", nullable = false) private UUID jobId;
    @Column(name = "user_id", nullable = false) private UUID userId;
    @Column(name = "assigned_by", nullable = false) private UUID assignedBy;
}
