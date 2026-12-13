package com.ambihire.candidates;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import java.io.Serializable;
import java.util.List;
import java.util.UUID;

public final class CandidateDtos {
    private CandidateDtos() {}
    public record UpdateCandidateRequest(@Size(max = 140) String name, @Size(max = 30) String phone,
                                         String headline, String summary, List<String> skills,
                                         Integer yearsExperience, String education, String location) {}
    public record CandidateResponse(UUID id, UUID userId, String name, String email, String phone,
                                    String headline, String summary, List<String> skills,
                                    Integer yearsExperience, String education, String location,
                                    String currentStatus, String resumeUrl) implements Serializable {}
    public record CreateCandidateRequest(@Size(max = 140) String name, @Email String email,
                                         String phone, List<String> skills, Integer yearsExperience,
                                         String education, String location) {}
}
