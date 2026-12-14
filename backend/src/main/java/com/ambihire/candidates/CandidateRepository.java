package com.ambihire.candidates;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;
import java.util.UUID;

public interface CandidateRepository extends JpaRepository<CandidateProfile, UUID> {
    Optional<CandidateProfile> findByUserId(UUID userId);
    Optional<CandidateProfile> findByEmailIgnoreCase(String email);
    Page<CandidateProfile> findByNameContainingIgnoreCase(String name, Pageable pageable);
    Page<CandidateProfile> findByVisibleToOrganizationsTrue(Pageable pageable);

    @Query("select distinct c from CandidateProfile c join ApplicationRecord a on a.candidateId = c.id " +
           "where a.organizationId = :orgId and (:name is null or lower(c.name) like lower(concat('%', :name, '%'))) " +
           "and (:skill is null or lower(c.skillsCsv) like lower(concat('%', :skill, '%'))) " +
           "and (:status is null or lower(c.currentStatus) = lower(:status))")
    Page<CandidateProfile> searchInOrganization(@Param("orgId") UUID orgId, @Param("name") String name,
                                                @Param("skill") String skill, @Param("status") String status,
                                                Pageable pageable);
}
