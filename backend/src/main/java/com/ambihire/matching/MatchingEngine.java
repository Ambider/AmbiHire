package com.ambihire.matching;

import com.ambihire.candidates.CandidateProfile;
import com.ambihire.jobs.Job;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Deterministic matching engine used when no batch-ranking contract exists in the external AI
 * service. Mandatory requirements are evaluated separately and never folded into the weighted score.
 */
@Service
public class MatchingEngine {
    private final MatchingWeights weights;

    public MatchingEngine(MatchingWeights weights) {
        this.weights = weights;
    }

    public MatchResult score(Job job, CandidateProfile candidate) {
        List<String> requiredSkills = split(job.getRequiredSkills());
        Set<String> candidateSkillKeys = normalizeSet(split(candidate.getSkillsCsv()));

        List<String> matchedSkills = new ArrayList<>();
        List<String> missingSkills = new ArrayList<>();
        for (String skill : requiredSkills) {
            if (candidateSkillKeys.contains(normalize(skill))) matchedSkills.add(skill);
            else missingSkills.add(skill);
        }
        int skillScore = requiredSkills.isEmpty() ? 100
                : (int) Math.round(100.0 * matchedSkills.size() / requiredSkills.size());

        List<String> mandatory = split(job.getMandatorySkills());
        boolean mandatoryMet = mandatory.stream().allMatch(skill -> candidateSkillKeys.contains(normalize(skill)));

        int educationScore = educationScore(job.getEducationRequirement(), candidate);
        int experienceScore = experienceScore(job, candidate);
        int locationScore = locationScore(job.getLocation(), candidate.getLocation());
        int qualificationScore = qualificationScore(job.getQualifications(), candidate);

        BigDecimal weighted = weights.weighted(skillScore, educationScore, experienceScore, locationScore, qualificationScore);
        return new MatchResult(weighted, skillScore, educationScore, experienceScore, locationScore, qualificationScore,
                matchedSkills, missingSkills, mandatoryMet, weights.version());
    }

    private int educationScore(String requirement, CandidateProfile candidate) {
        if (isBlank(requirement)) return 100;
        if (isBlank(candidate.getEducation())) return 0;
        String expected = requirement.toLowerCase(Locale.ROOT).trim();
        String actual = candidate.getEducation().toLowerCase(Locale.ROOT);
        if (actual.contains(expected) || expected.contains(actual)) return 100;
        Set<String> required = tokens(requirement);
        if (required.isEmpty()) return 100;
        long found = required.stream().filter(token -> actual.contains(token)).count();
        return percentage(found, required.size());
    }

    private int experienceScore(Job job, CandidateProfile candidate) {
        Integer min = job.getExperienceMin();
        Integer max = job.getExperienceMax();
        if (min == null && max == null) return 100;
        Integer years = candidate.getYearsExperience();
        if (years == null) return 40;
        if (min != null && years < min) {
            if (min <= 0) return 100;
            return (int) Math.max(0, Math.round(100.0 * years / min));
        }
        if (max != null && years > max) {
            // Over-qualification is still relevant, but ranks slightly below an in-range candidate.
            return 85;
        }
        return 100;
    }

    private int locationScore(String jobLocation, String candidateLocation) {
        if (isBlank(jobLocation)) return 100;
        String job = jobLocation.toLowerCase(Locale.ROOT);
        if (job.contains("remote") || job.contains("hybrid") || job.contains("anywhere") || job.contains("wfh")) {
            return 100;
        }
        if (isBlank(candidateLocation)) return 40;
        Set<String> jobTokens = tokens(jobLocation);
        Set<String> candidateTokens = tokens(candidateLocation);
        boolean overlap = jobTokens.stream().anyMatch(candidateTokens::contains);
        return overlap ? 100 : 30;
    }

    private int qualificationScore(String qualifications, CandidateProfile candidate) {
        if (isBlank(qualifications)) return 100;
        Set<String> required = tokens(qualifications);
        if (required.isEmpty()) return 100;
        String haystack = String.join(" ",
                nullToEmpty(candidate.getSummary()), nullToEmpty(candidate.getEducation()),
                nullToEmpty(candidate.getSkillsCsv()), nullToEmpty(candidate.getHeadline()))
                .toLowerCase(Locale.ROOT);
        long found = required.stream().filter(haystack::contains).count();
        return percentage(found, required.size());
    }

    private int percentage(long found, long total) {
        return (int) Math.max(0, Math.min(100, Math.round(100.0 * found / total)));
    }

    public static List<String> split(String pipeSeparated) {
        if (pipeSeparated == null || pipeSeparated.isBlank()) return List.of();
        return Arrays.stream(pipeSeparated.split("\\|"))
                .map(String::trim)
                .filter(value -> !value.isBlank())
                .distinct()
                .toList();
    }

    private Set<String> normalizeSet(List<String> values) {
        return values.stream().map(this::normalize).collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private String normalize(String value) {
        return value.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9+#]", "");
    }

    private Set<String> tokens(String text) {
        if (text == null) return Set.of();
        return Arrays.stream(text.toLowerCase(Locale.ROOT).split("[^a-z0-9+#]+"))
                .filter(token -> token.length() >= 3)
                .filter(token -> !Set.of("and", "the", "with", "for", "from", "years", "year", "plus").contains(token))
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private boolean isBlank(String value) { return value == null || value.isBlank(); }
    private String nullToEmpty(String value) { return value == null ? "" : value; }

    public record MatchResult(BigDecimal matchScore, int skillScore, int educationScore, int experienceScore,
                              int locationScore, int qualificationScore, List<String> matchedSkills,
                              List<String> missingSkills, boolean mandatoryRequirementsMet,
                              String algorithmVersion) {
        public String matchedSkillsCsv() { return String.join("|", matchedSkills); }
        public String missingSkillsCsv() { return String.join("|", missingSkills); }
    }
}
