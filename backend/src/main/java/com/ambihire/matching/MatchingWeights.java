package com.ambihire.matching;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Versioned, configurable weights for deterministic candidate/job matching.
 * The weighted score is a relevance signal — never a probability of hiring success.
 */
@Component
public class MatchingWeights {
    private final BigDecimal skills;
    private final BigDecimal education;
    private final BigDecimal experience;
    private final BigDecimal location;
    private final BigDecimal qualifications;
    private final String version;
    private final BigDecimal total;

    public MatchingWeights(
            @Value("${ambihire.matching.weights.skills:0.40}") BigDecimal skills,
            @Value("${ambihire.matching.weights.education:0.25}") BigDecimal education,
            @Value("${ambihire.matching.weights.experience:0.15}") BigDecimal experience,
            @Value("${ambihire.matching.weights.location:0.10}") BigDecimal location,
            @Value("${ambihire.matching.weights.qualifications:0.10}") BigDecimal qualifications,
            @Value("${ambihire.matching.algorithm-version:v1}") String version) {
        this.skills = skills;
        this.education = education;
        this.experience = experience;
        this.location = location;
        this.qualifications = qualifications;
        this.version = version;
        this.total = skills.add(education).add(experience).add(location).add(qualifications);
        if (total.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalStateException("Matching weights must sum to a positive value");
        }
    }

    public BigDecimal skills() { return skills; }
    public BigDecimal education() { return education; }
    public BigDecimal experience() { return experience; }
    public BigDecimal location() { return location; }
    public BigDecimal qualifications() { return qualifications; }
    public BigDecimal total() { return total; }
    public String version() { return version; }

    public BigDecimal weighted(int skill, int education, int experience, int location, int qualifications) {
        BigDecimal score = BigDecimal.valueOf(skill).multiply(this.skills)
                .add(BigDecimal.valueOf(education).multiply(this.education))
                .add(BigDecimal.valueOf(experience).multiply(this.experience))
                .add(BigDecimal.valueOf(location).multiply(this.location))
                .add(BigDecimal.valueOf(qualifications).multiply(this.qualifications))
                .divide(total, 4, RoundingMode.HALF_UP);
        return score.setScale(2, RoundingMode.HALF_UP).max(BigDecimal.ZERO).min(BigDecimal.valueOf(100));
    }
}
