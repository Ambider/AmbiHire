package com.ambihire.audit;

import com.ambihire.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "audit_logs", indexes = {
        @Index(name = "idx_audit_org_created", columnList = "organization_id, created_at"),
        @Index(name = "idx_audit_actor", columnList = "actor_user_id")
})
public class AuditLog extends BaseEntity {
    @Column(name = "organization_id") private UUID organizationId;
    @Column(name = "actor_user_id") private UUID actorUserId;
    @Column(nullable = false, length = 80) private String action;
    @Column(name = "resource_type", length = 80) private String resourceType;
    @Column(name = "resource_id", length = 80) private String resourceId;
    @Column(name = "ip_address", length = 60) private String ipAddress;
    @Column(name = "user_agent", length = 500) private String userAgent;
    @Column(columnDefinition = "text") private String details;
}
