package com.ambihire.organization;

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

import java.time.Instant;
import java.util.UUID;

/**
 * Email invitation for an existing or future AmbiHire user to join an organisation.
 * Only a SHA-256 hash of the raw token is persisted; the raw token is emailed once.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "organization_invitations", uniqueConstraints = {
        @UniqueConstraint(name = "uk_org_invitation_token", columnNames = "token_hash")
}, indexes = {
        @Index(name = "idx_org_invitations_org_status", columnList = "organization_id, status"),
        @Index(name = "idx_org_invitations_email", columnList = "email")
})
public class OrganizationInvitation extends BaseEntity {
    @Column(name = "organization_id", nullable = false) private UUID organizationId;
    @Column(nullable = false, length = 190) private String email;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private OrganizationRole role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private OrganizationInvitationStatus status = OrganizationInvitationStatus.PENDING;

    @Column(name = "token_hash", nullable = false, length = 64) private String tokenHash;
    @Column(name = "invited_by", nullable = false) private UUID invitedBy;
    @Column(name = "expires_at", nullable = false) private Instant expiresAt;
    @Column(name = "accepted_at") private Instant acceptedAt;
    @Column(name = "accepted_by_user_id") private UUID acceptedByUserId;

    public boolean isUsable() {
        return status == OrganizationInvitationStatus.PENDING && expiresAt.isAfter(Instant.now());
    }
}
