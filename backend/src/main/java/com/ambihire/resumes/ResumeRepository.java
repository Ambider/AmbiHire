package com.ambihire.resumes;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ResumeRepository extends JpaRepository<ResumeDocument, UUID> {
    List<ResumeDocument> findByCandidateIdAndActiveTrueOrderByCreatedAtDesc(UUID candidateId);
    Optional<ResumeDocument> findFirstByCandidateIdAndActiveTrueOrderByCreatedAtDesc(UUID candidateId);
}
