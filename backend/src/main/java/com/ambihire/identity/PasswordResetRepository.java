package com.ambihire.identity;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PasswordResetRepository
        extends JpaRepository<PasswordResetToken, UUID> {

    Optional<PasswordResetToken> findByTokenHashAndUsedAtIsNull(
            String tokenHash
    );

    List<PasswordResetToken> findAllByUserIdAndUsedAtIsNull(UUID userId);

    // Diagnostic method
    long countByTokenHash(String tokenHash);
}