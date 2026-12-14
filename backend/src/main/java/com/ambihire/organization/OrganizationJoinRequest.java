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

/** A user's request to join an organisation. Approval always creates a HIRING_MANAGER membership. */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "organization_join_requests", uniqueConstraints = {
        @UniqueConstraint(name = "uk_org_join_request_user", columnNames = {"organization_id", "user_id"})
}, indexes = {
        @Index(name = "idx_org_join_requests_org_status", columnList = "organization_id, status")
})
public class OrganizationJoinRequest extends BaseEntity {
    @Column(name = "organization_id", nullable = false) private UUID organizationId;
    @Column(name = "user_id", nullable = false) private UUID userId;
    @Column(columnDefinition = "text") private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private JoinRequestStatus status = JoinRequestStatus.PENDING;

    @Column(name = "reviewed_by") private UUID reviewedBy;
    @Column(name = "reviewed_at") private Instant reviewedAt;
}
