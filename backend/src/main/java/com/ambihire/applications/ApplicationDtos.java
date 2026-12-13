package com.ambihire.applications;

import com.ambihire.common.ApplicationStatus;
import com.ambihire.common.ScreeningStatus;
import jakarta.validation.constraints.NotNull;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class ApplicationDtos {
    private ApplicationDtos() {}
    public record CreateApplicationRequest(@NotNull UUID jobId, String coverLetter, String source) {}
    public record StatusUpdateRequest(@NotNull ApplicationStatus status) {}
    public record ApplicationResponse(UUID id, UUID organizationId, UUID jobId, UUID candidateId,
                                      String coverLetter, String source, ApplicationStatus status,
                                      ScreeningStatus screeningStatus, BigDecimal matchScore,
                                      String screeningSummary, Instant appliedAt, Instant statusUpdatedAt) implements Serializable {}
}
