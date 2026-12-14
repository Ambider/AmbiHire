package com.ambihire.organization;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface OrganizationMemberRepository extends JpaRepository<OrganizationMember, UUID> {
    Optional<OrganizationMember> findByOrganizationIdAndUserId(UUID organizationId, UUID userId);
    Optional<OrganizationMember> findByOrganizationIdAndUserIdAndStatus(UUID organizationId, UUID userId, MembershipStatus status);
    List<OrganizationMember> findByUserIdAndStatusOrderByCreatedAtAsc(UUID userId, MembershipStatus status);
    List<OrganizationMember> findByOrganizationIdAndStatusOrderByCreatedAtAsc(UUID organizationId, MembershipStatus status);
    List<OrganizationMember> findByOrganizationIdOrderByCreatedAtAsc(UUID organizationId);
    boolean existsByOrganizationIdAndUserIdAndStatus(UUID organizationId, UUID userId, MembershipStatus status);
    long countByOrganizationIdAndRoleAndStatus(UUID organizationId, OrganizationRole role, MembershipStatus status);
}
