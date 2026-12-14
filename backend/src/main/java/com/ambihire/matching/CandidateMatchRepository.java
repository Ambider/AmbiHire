package com.ambihire.matching;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CandidateMatchRepository extends JpaRepository<CandidateMatch, UUID> {
    Optional<CandidateMatch> findByCandidateIdAndJobId(UUID candidateId, UUID jobId);
    List<CandidateMatch> findByJobIdAndOrganizationId(UUID jobId, UUID organizationId);
    List<CandidateMatch> findByCandidateId(UUID candidateId);
    long countByJobIdAndOrganizationId(UUID jobId, UUID organizationId);
    void deleteByJobIdAndOrganizationId(UUID jobId, UUID organizationId);
    void deleteByCandidateId(UUID candidateId);

    /** Recommended candidates only: visible profiles that have not applied, mandatory-first ordering. */
    @Query("""
            select m from CandidateMatch m, CandidateProfile c
            where m.candidateId = c.id
              and c.visibleToOrganizations = true
              and m.jobId = :jobId
              and m.organizationId = :organizationId
              and not exists (select a.id from ApplicationRecord a where a.jobId = :jobId and a.candidateId = m.candidateId)
            order by m.mandatoryRequirementsMet desc, m.matchScore desc
            """)
    Page<CandidateMatch> findRecommended(@Param("jobId") UUID jobId,
                                         @Param("organizationId") UUID organizationId,
                                         Pageable pageable);

    @Query("""
            select m from CandidateMatch m, CandidateProfile c
            where m.candidateId = c.id
              and c.visibleToOrganizations = true
              and m.jobId = :jobId
              and m.organizationId = :organizationId
              and m.mandatoryRequirementsMet = true
              and not exists (select a.id from ApplicationRecord a where a.jobId = :jobId and a.candidateId = m.candidateId)
            order by m.matchScore desc
            """)
    Page<CandidateMatch> findRecommendedWithMandatoryMet(@Param("jobId") UUID jobId,
                                                          @Param("organizationId") UUID organizationId,
                                                          Pageable pageable);
}
