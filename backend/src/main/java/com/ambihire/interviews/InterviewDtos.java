package com.ambihire.interviews;

import com.ambihire.common.InterviewMode;
import com.ambihire.common.InterviewStatus;
import com.ambihire.common.Recommendation;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class InterviewDtos {
    private InterviewDtos() {}
    public record CreateInterviewRequest(@NotNull UUID applicationId, @NotNull UUID interviewerUserId,
                                         @NotNull Instant scheduledAt, @NotNull InterviewMode mode,
                                         String meetingLink, String location, String notes, String timezone) {}
    public record UpdateInterviewRequest(Instant scheduledAt, InterviewMode mode, InterviewStatus status,
                                         String meetingLink, String location, String notes, String timezone) {}
    public record EvaluationRequest(@NotNull @DecimalMin("0.0") @DecimalMax("10.0") BigDecimal score,
                                    String feedback, @NotNull Recommendation recommendation) {}
    public record InterviewResponse(UUID id, UUID applicationId, UUID interviewerUserId, Instant scheduledAt,
                                    InterviewMode mode, InterviewStatus status, String meetingLink,
                                    String location, String notes, String timezone, Instant createdAt) implements Serializable {}
    public record EvaluationResponse(UUID id, UUID interviewId, UUID interviewerUserId, BigDecimal score,
                                     String feedback, Recommendation recommendation, Instant createdAt) implements Serializable {}
}
