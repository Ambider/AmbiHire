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
 * Organisation membership. This table — not {@code users.organization_id} and not the JWT —
 * is the authoritative link between a user and an organisation.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "organization_members", uniqueConstraints = {
        @UniqueConstraint(name = "uk_org_member_user_org", columnNames = {"user_id", "organization_id"})
}, indexes = {
        @Index(name = "idx_org_members_org_status", columnList = "organization_id, status"),
        @Index(name = "idx_org_members_user_status", columnList = "user_id, status")
})
public class OrganizationMember extends BaseEntity {
    @Column(name = "organization_id", nullable = false) private UUID organizationId;
    @Column(name = "user_id", nullable = false) private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private OrganizationRole role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MembershipStatus status = MembershipStatus.INVITED;

    @Column(name = "joined_at") private Instant joinedAt;

    public boolean isActive() {
        return status == MembershipStatus.ACTIVE;
    }
}
