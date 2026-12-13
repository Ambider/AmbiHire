package com.ambihire.interviews;

import com.ambihire.common.BaseEntity;
import com.ambihire.common.Recommendation;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "interview_evaluations", indexes = {
        @Index(name = "idx_evaluations_interview", columnList = "interview_id"),
        @Index(name = "idx_evaluations_interviewer", columnList = "interviewer_user_id")
})
public class InterviewEvaluation extends BaseEntity {
    @Column(name = "interview_id", nullable = false) private UUID interviewId;
    @Column(name = "interviewer_user_id", nullable = false) private UUID interviewerUserId;
    @Column(nullable = false, precision = 4, scale = 2) private BigDecimal score;
    @Column(columnDefinition = "text") private String feedback;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20) private Recommendation recommendation;
}
