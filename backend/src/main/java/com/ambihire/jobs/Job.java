package com.ambihire.jobs;

import com.ambihire.common.BaseEntity;
import com.ambihire.common.JobStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "jobs", indexes = {
        @Index(name = "idx_jobs_org_status", columnList = "organization_id, status"),
        @Index(name = "idx_jobs_created", columnList = "created_at")
})
public class Job extends BaseEntity {
    @Column(name = "organization_id", nullable = false) private UUID organizationId;
    @Column(name = "created_by", nullable = false) private UUID createdBy;
    @Column(nullable = false, length = 180) private String title;
    @Column(nullable = false, columnDefinition = "text") private String description;
    @Column(name = "required_skills", columnDefinition = "text") private String requiredSkills;
    @Column(name = "mandatory_skills", columnDefinition = "text") private String mandatorySkills;
    @Column(name = "education_requirement", length = 180) private String educationRequirement;
    @Column(columnDefinition = "text") private String qualifications;
    @Column(length = 140) private String location;
    @Column(name = "employment_type", length = 30) private String employmentType = "FULL_TIME";
    @Column(name = "experience_min") private Integer experienceMin;
    @Column(name = "experience_max") private Integer experienceMax;
    @Column(name = "salary_min", precision = 14, scale = 2) private BigDecimal salaryMin;
    @Column(name = "salary_max", precision = 14, scale = 2) private BigDecimal salaryMax;
    @Column(length = 8) private String currency = "INR";
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20) private JobStatus status = JobStatus.DRAFT;
    @Column(name = "published_at") private Instant publishedAt;
    @Column(name = "deleted", nullable = false) private boolean deleted = false;
}
