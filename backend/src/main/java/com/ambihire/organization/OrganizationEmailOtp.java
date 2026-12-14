package com.ambihire.organization;

import com.ambihire.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

/**
 * Business email OTP. The OTP value is never stored or logged in plaintext:
 * {@code otpHash = SHA-256(otpSalt + ':' + otp)}.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "organization_email_otps", indexes = {
        @Index(name = "idx_org_otps_org_created", columnList = "organization_id, created_at"),
        @Index(name = "idx_org_otps_email", columnList = "email")
})
public class OrganizationEmailOtp extends BaseEntity {
    @Column(name = "organization_id", nullable = false) private UUID organizationId;
    @Column(nullable = false, length = 190) private String email;
    @Column(name = "otp_hash", nullable = false, length = 64) private String otpHash;
    @Column(name = "otp_salt", nullable = false, length = 64) private String otpSalt;
    @Column(name = "expires_at", nullable = false) private Instant expiresAt;
    @Column(nullable = false) private int attempts = 0;
    @Column(name = "max_attempts", nullable = false) private int maxAttempts = 5;
    @Column(name = "consumed_at") private Instant consumedAt;
    @Column(name = "last_sent_at", nullable = false) private Instant lastSentAt = Instant.now();

    public boolean isConsumed() { return consumedAt != null; }
    public boolean isExpired() { return !expiresAt.isAfter(Instant.now()); }
}
