package com.ambihire.jobs;

import com.ambihire.common.JobStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class JobDtos {
    private JobDtos() {}

    /**
     * {@code status} is accepted for backward compatibility but ignored: new jobs always start as DRAFT.
     */
    public record CreateJobRequest(@NotBlank @Size(max = 180) String title,
                                   @NotBlank String description,
                                   List<String> requiredSkills,
                                   List<String> mandatorySkills,
                                   String educationRequirement,
                                   String qualifications,
                                   String location,
                                   String employmentType,
                                   Integer experienceMin,
                                   Integer experienceMax,
                                   BigDecimal salaryMin,
                                   BigDecimal salaryMax,
                                   String currency,
                                   JobStatus status) {}
    /** {@code status} is accepted for compatibility but ignored; use the publish/pause/close endpoints. */
    public record UpdateJobRequest(String title, String description, List<String> requiredSkills,
                                   List<String> mandatorySkills, String educationRequirement,
                                   String qualifications, String location, String employmentType,
                                   Integer experienceMin, Integer experienceMax, BigDecimal salaryMin,
                                   BigDecimal salaryMax, String currency, JobStatus status) {}
    public record JobResponse(UUID id, UUID organizationId, UUID createdBy, String title,
                              String description, List<String> requiredSkills, List<String> mandatorySkills,
                              String educationRequirement, String qualifications, String location,
                              String employmentType, Integer experienceMin, Integer experienceMax,
                              BigDecimal salaryMin, BigDecimal salaryMax, String currency,
                              JobStatus status, Instant publishedAt, Instant createdAt) implements Serializable {}

    public record AssignJobRequest(@jakarta.validation.constraints.NotNull UUID userId) {}

    public record JobAssignmentResponse(UUID id, UUID jobId, UUID userId, String name, String email,
                                        Instant assignedAt) implements Serializable {}
}
