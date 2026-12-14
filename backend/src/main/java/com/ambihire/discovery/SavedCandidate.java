package com.ambihire.discovery;

import com.ambihire.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

/**
 * Organisation/job-scoped staff interaction with a discovered candidate.
 * Keeping this separate from {@code applications} means shortlisting a recommended
 * candidate never silently creates an application on the candidate's behalf.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "saved_candidates", uniqueConstraints = {
        @UniqueConstraint(name = "uk_saved_candidate_job_candidate", columnNames = {"job_id", "candidate_id"})
}, indexes = {
        @Index(name = "idx_saved_candidates_org_job", columnList = "organization_id, job_id"),
        @Index(name = "idx_saved_candidates_stage", columnList = "organization_id, stage")
})
public class SavedCandidate extends BaseEntity {
    @Column(name = "organization_id", nullable = false) private UUID organizationId;
    @Column(name = "job_id", nullable = false) private UUID jobId;
    @Column(name = "candidate_id", nullable = false) private UUID candidateId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private DiscoveryStage stage = DiscoveryStage.SAVED;

    @Column(columnDefinition = "text") private String note;
    @Column(name = "created_by", nullable = false) private UUID createdBy;
}
