package com.ambihire.candidates;

import com.ambihire.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "candidate_profiles", indexes = {
        @Index(name = "idx_candidates_user", columnList = "user_id", unique = true),
        @Index(name = "idx_candidates_email", columnList = "email")
})
public class CandidateProfile extends BaseEntity {
    @Column(name = "user_id", nullable = false, unique = true) private UUID userId;
    @Column(nullable = false, length = 140) private String name;
    @Column(nullable = false, length = 190) private String email;
    @Column(length = 30) private String phone;
    @Column(length = 180) private String headline;
    @Column(columnDefinition = "text") private String summary;
    @Column(name = "skills_csv", columnDefinition = "text") private String skillsCsv;
    @Column(name = "years_experience") private Integer yearsExperience;
    @Column(length = 180) private String education;
    @Column(length = 140) private String location;
    @Column(name = "current_status", length = 30) private String currentStatus = "APPLIED";
    @Column(name = "resume_url", length = 700) private String resumeUrl;
}
