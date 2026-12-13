package com.ambihire.offers;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;
import java.util.UUID;

public interface OfferRepository extends JpaRepository<Offer, UUID> {
    Page<Offer> findByOrganizationId(UUID organizationId, Pageable pageable);
    Optional<Offer> findByIdAndApplicationId(UUID id, UUID applicationId);
    Optional<Offer> findByApplicationId(UUID applicationId);
    @Query("select o from Offer o join ApplicationRecord a on a.id = o.applicationId where a.candidateId = :candidateId")
    Page<Offer> findByCandidateId(@Param("candidateId") UUID candidateId, Pageable pageable);
}
