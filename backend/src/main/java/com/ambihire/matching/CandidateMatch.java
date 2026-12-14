package com.ambihire.matching;

import com.ambihire.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "candidate_matches", uniqueConstraints = {
        @UniqueConstraint(name = "uk_candidate_match_job_candidate", columnNames = {"candidate_id", "job_id"})
}, indexes = {
        @Index(name = "idx_candidate_matches_job_score", columnList = "job_id, match_score"),
        @Index(name = "idx_candidate_matches_org_job", columnList = "organization_id, job_id")
})
public class CandidateMatch extends BaseEntity {
    @Column(name = "organization_id", nullable = false) private UUID organizationId;
    @Column(name = "candidate_id", nullable = false) private UUID candidateId;
    @Column(name = "job_id", nullable = false) private UUID jobId;

    @Column(name = "match_score", nullable = false, precision = 5, scale = 2) private BigDecimal matchScore;
    @Column(name = "skill_score", nullable = false) private int skillScore;
    @Column(name = "education_score", nullable = false) private int educationScore;
    @Column(name = "experience_score", nullable = false) private int experienceScore;
    @Column(name = "location_score", nullable = false) private int locationScore;
    @Column(name = "qualification_score", nullable = false) private int qualificationScore;

    @Column(name = "matched_skills", columnDefinition = "text") private String matchedSkills;
    @Column(name = "missing_skills", columnDefinition = "text") private String missingSkills;
    @Column(name = "mandatory_requirements_met", nullable = false) private boolean mandatoryRequirementsMet;

    @Column(name = "algorithm_version", nullable = false, length = 30) private String algorithmVersion;
    @Column(name = "calculated_at", nullable = false) private Instant calculatedAt = Instant.now();
}
