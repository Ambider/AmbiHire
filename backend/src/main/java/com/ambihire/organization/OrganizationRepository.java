package com.ambihire.organization;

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
public interface OrganizationRepository extends JpaRepository<Organization, UUID> {
    Optional<Organization> findBySlug(String slug);
    boolean existsBySlug(String slug);
    boolean existsByOfficialEmailIgnoreCase(String officialEmail);
    boolean existsByRegistrationNumberIgnoreCase(String registrationNumber);
    java.util.Optional<Organization> findByRegistrationNumberIgnoreCase(String registrationNumber);

    @Query("select o from Organization o where lower(o.officialEmail) like lower(concat('%@', :domain))")
    List<Organization> findByOfficialEmailDomain(@Param("domain") String domain);

    Page<Organization> findByVerificationStatus(VerificationStatus status, Pageable pageable);
    long countByVerificationStatus(VerificationStatus status);
}
