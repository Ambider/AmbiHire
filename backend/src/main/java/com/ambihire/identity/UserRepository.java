package com.ambihire.identity;

import com.ambihire.common.Role;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    Page<User> findByOrganizationId(UUID organizationId, Pageable pageable);
    Page<User> findByOrganizationIdAndRole(UUID organizationId, Role role, Pageable pageable);
    long countByOrganizationIdAndRole(UUID organizationId, Role role);
}
