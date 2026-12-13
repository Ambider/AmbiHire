package com.ambihire.notifications;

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

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "notifications", indexes = {
        @Index(name = "idx_notifications_recipient_created", columnList = "recipient_user_id, created_at"),
        @Index(name = "idx_notifications_unread", columnList = "recipient_user_id, read_at")
})
public class Notification extends BaseEntity {
    @Column(name = "organization_id") private UUID organizationId;

    // Explicit setter keeps this field writable even if Lombok annotation processing
    // is unavailable in a particular build environment.
    public void setOrganizationId(UUID organizationId) {
        this.organizationId = organizationId;
    }
    @Column(name = "recipient_user_id", nullable = false) private UUID recipientUserId;
    @Column(nullable = false, length = 180) private String title;
    @Column(nullable = false, columnDefinition = "text") private String message;
    @Column(nullable = false, length = 40) private String type = "GENERAL";
    @Column(name = "related_resource_type", length = 40) private String relatedResourceType;
    @Column(name = "related_resource_id") private UUID relatedResourceId;
    @Column(name = "read_at") private Instant readAt;
}
