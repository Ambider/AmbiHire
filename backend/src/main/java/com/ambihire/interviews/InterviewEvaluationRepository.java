package com.ambihire.interviews;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface InterviewEvaluationRepository extends JpaRepository<InterviewEvaluation, UUID> {
    List<InterviewEvaluation> findByInterviewIdOrderByCreatedAtDesc(UUID interviewId);
}
