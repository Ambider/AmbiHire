package com.ambihire.applications;

import com.ambihire.common.ApplicationStatus;
import com.ambihire.common.BaseEntity;
import com.ambihire.common.ScreeningStatus;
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
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "applications", uniqueConstraints = {
        @UniqueConstraint(name = "uk_application_job_candidate", columnNames = {"job_id", "candidate_id"})
}, indexes = {
        @Index(name = "idx_applications_org_status", columnList = "organization_id, status"),
        @Index(name = "idx_applications_candidate", columnList = "candidate_id"),
        @Index(name = "idx_applications_job", columnList = "job_id")
})
public class ApplicationRecord extends BaseEntity {
    @Column(name = "organization_id", nullable = false) private UUID organizationId;
    @Column(name = "job_id", nullable = false) private UUID jobId;
    @Column(name = "candidate_id", nullable = false) private UUID candidateId;
    @Column(name = "cover_letter", columnDefinition = "text") private String coverLetter;
    @Column(length = 50) private String source = "DIRECT";
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 24) private ApplicationStatus status = ApplicationStatus.APPLIED;
    @Enumerated(EnumType.STRING) @Column(name = "screening_status", nullable = false, length = 20) private ScreeningStatus screeningStatus = ScreeningStatus.NOT_REQUESTED;
    @Column(name = "match_score", precision = 5, scale = 2) private BigDecimal matchScore;
    @Column(name = "screening_summary", columnDefinition = "text") private String screeningSummary;
    @Column(name = "screening_error", columnDefinition = "text") private String screeningError;
    @Column(name = "applied_at", nullable = false) private Instant appliedAt = Instant.now();
    @Column(name = "status_updated_at", nullable = false) private Instant statusUpdatedAt = Instant.now();
}
