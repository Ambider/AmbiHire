package com.ambihire.organization;

import com.ambihire.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

/** Auditable verification case: the evidence snapshot and the decision trail. */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "organization_verifications", indexes = {
        @Index(name = "idx_org_verifications_org_created", columnList = "organization_id, created_at"),
        @Index(name = "idx_org_verifications_status", columnList = "status")
})
public class OrganizationVerification extends BaseEntity {
    @Column(name = "organization_id", nullable = false) private UUID organizationId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private VerificationStatus status = VerificationStatus.PENDING;

    @Column(name = "submitted_by") private UUID submittedBy;
    @Column(name = "evidence_summary", columnDefinition = "text") private String evidenceSummary;

    @Enumerated(EnumType.STRING)
    @Column(name = "risk_level", length = 20)
    private RiskLevel riskLevel = RiskLevel.UNKNOWN;

    @Column(name = "risk_factors", columnDefinition = "text") private String riskFactors;
    @Column(length = 40) private String recommendation;

    @Column(name = "reviewed_by") private UUID reviewedBy;
    @Column(name = "reviewed_at") private Instant reviewedAt;
    @Column(name = "decision_notes", columnDefinition = "text") private String decisionNotes;
}
