package com.ambihire.interviews;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.UUID;

public interface InterviewRepository extends JpaRepository<Interview, UUID> {
    Page<Interview> findByOrganizationId(UUID organizationId, Pageable pageable);
    Page<Interview> findByInterviewerUserId(UUID interviewerUserId, Pageable pageable);
    @Query("select i from Interview i join ApplicationRecord a on a.id = i.applicationId where a.candidateId = :candidateId")
    Page<Interview> findByCandidateId(@Param("candidateId") UUID candidateId, Pageable pageable);
    long countByOrganizationIdAndStatus(UUID organizationId, com.ambihire.common.InterviewStatus status);
    long countByStatus(com.ambihire.common.InterviewStatus status);
}
