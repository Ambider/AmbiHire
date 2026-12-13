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

    public record CreateJobRequest(@NotBlank @Size(max = 180) String title,
                                   @NotBlank String description,
                                   List<String> requiredSkills,
                                   String location,
                                   String employmentType,
                                   Integer experienceMin,
                                   Integer experienceMax,
                                   BigDecimal salaryMin,
                                   BigDecimal salaryMax,
                                   String currency,
                                   JobStatus status) {}
    public record UpdateJobRequest(String title, String description, List<String> requiredSkills,
                                   String location, String employmentType, Integer experienceMin,
                                   Integer experienceMax, BigDecimal salaryMin, BigDecimal salaryMax,
                                   String currency, JobStatus status) {}
    public record JobResponse(UUID id, UUID organizationId, UUID createdBy, String title,
                              String description, List<String> requiredSkills, String location,
                              String employmentType, Integer experienceMin, Integer experienceMax,
                              BigDecimal salaryMin, BigDecimal salaryMax, String currency,
                              JobStatus status, Instant publishedAt, Instant createdAt) implements Serializable {}
}
