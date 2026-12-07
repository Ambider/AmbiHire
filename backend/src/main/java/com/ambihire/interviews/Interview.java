package com.ambihire.interviews;

import com.ambihire.common.BaseEntity;
import com.ambihire.common.InterviewMode;
import com.ambihire.common.InterviewStatus;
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

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "interviews", indexes = {
        @Index(name = "idx_interviews_org_schedule", columnList = "organization_id, scheduled_at"),
        @Index(name = "idx_interviews_application", columnList = "application_id")
})
public class Interview extends BaseEntity {
    @Column(name = "organization_id", nullable = false) private UUID organizationId;
    @Column(name = "application_id", nullable = false) private UUID applicationId;
    @Column(name = "interviewer_user_id", nullable = false) private UUID interviewerUserId;
    @Column(name = "created_by", nullable = false) private UUID createdBy;
    @Column(name = "scheduled_at", nullable = false) private Instant scheduledAt;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 16) private InterviewMode mode;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20) private InterviewStatus status = InterviewStatus.SCHEDULED;
    @Column(name = "meeting_link", length = 700) private String meetingLink;
    @Column(length = 250) private String location;
    @Column(columnDefinition = "text") private String notes;
    @Column(name = "timezone", length = 60) private String timezone = "Asia/Kolkata";
}
