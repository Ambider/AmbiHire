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

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "organizations", indexes = {
        @Index(name = "idx_organizations_verification", columnList = "verification_status"),
        @Index(name = "idx_organizations_email", columnList = "official_email")
})
public class Organization extends BaseEntity {
    @Column(nullable = false, length = 160) private String name;
    @Column(nullable = false, unique = true, length = 100) private String slug;
    @Column(nullable = false, length = 40) private String plan = "STARTER";
    @Column(nullable = false) private boolean active = true;

    @Column(name = "official_email", length = 190) private String officialEmail;
    @Column(length = 500) private String website;
    @Column(length = 120) private String industry;
    @Column(name = "company_size", length = 40) private String companySize;
    @Column(columnDefinition = "text") private String description;
    @Column(name = "registration_number", length = 120) private String registrationNumber;
    @Column(name = "logo_url", length = 700) private String logoUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "verification_status", nullable = false, length = 30)
    private VerificationStatus verificationStatus = VerificationStatus.PENDING;

    @Enumerated(EnumType.STRING)
    @Column(name = "email_verification_status", nullable = false, length = 20)
    private EmailVerificationStatus emailVerificationStatus = EmailVerificationStatus.PENDING;

    @Column(name = "email_verified_at") private Instant emailVerifiedAt;
    @Column(name = "domain_verified", nullable = false) private boolean domainVerified = false;
    @Column(name = "domain_verified_at") private Instant domainVerifiedAt;
    @Column(name = "domain_verification_token_hash", length = 64) private String domainVerificationTokenHash;

    @Enumerated(EnumType.STRING)
    @Column(name = "risk_level", length = 20)
    private RiskLevel riskLevel = RiskLevel.UNKNOWN;

    @Column(name = "verification_notes", columnDefinition = "text") private String verificationNotes;
    @Column(name = "suspended_reason", columnDefinition = "text") private String suspendedReason;
    @Column(name = "suspended_at") private Instant suspendedAt;

    public boolean isSuspended() {
        return !active || verificationStatus == VerificationStatus.SUSPENDED;
    }

    public boolean canPublishJobs() {
        return active && verificationStatus == VerificationStatus.VERIFIED;
    }

    public static Organization platformOrganization() {
        Organization organization = new Organization();
        organization.setName("AmbiHire Platform");
        organization.setSlug("ambihire-platform");
        organization.setPlan("INTERNAL");
        organization.setVerificationStatus(VerificationStatus.VERIFIED);
        organization.setEmailVerificationStatus(EmailVerificationStatus.VERIFIED);
        return organization;
    }
}
