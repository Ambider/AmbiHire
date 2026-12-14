package com.ambihire.discovery;

import com.ambihire.common.ApplicationStatus;
import jakarta.validation.constraints.Size;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class CandidateDiscoveryDtos {
    private CandidateDiscoveryDtos() {}

    /** A candidate surfaced to organisation staff. Contact fields are null unless consent allows sharing. */
    public record DiscoveryCandidateResponse(UUID candidateId, UUID userId, String name, String email, String phone,
                                             String headline, String summary, List<String> skills,
                                             Integer yearsExperience, String education, String location,
                                             String currentStatus, String resumeUrl,
                                             boolean contactShared,
                                             BigDecimal matchScore, Integer skillScore, Integer educationScore,
                                             Integer experienceScore, Integer locationScore,
                                             Integer qualificationScore, boolean mandatoryRequirementsMet,
                                             List<String> matchedSkills, List<String> missingSkills,
                                             String algorithmVersion, Instant matchedAt,
                                             UUID applicationId, ApplicationStatus applicationStatus,
                                             DiscoveryStage stage, String note) implements Serializable {}

    public record MarkCandidateRequest(@Size(max = 2000) String note) {}

    public record ContactRevealResponse(UUID candidateId, String name, String email, String phone,
                                        boolean contactShared, String message) implements Serializable {}

    public record RefreshResponse(UUID jobId, int candidatesProcessed) implements Serializable {}
}
