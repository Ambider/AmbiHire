package com.ambihire.identity;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;


@Repository
public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {
    Optional<RefreshToken> findByTokenHashAndRevokedAtIsNull(String tokenHash);
    @Modifying
    @Query("""
    update RefreshToken t
    set t.revokedAt = CURRENT_TIMESTAMP
    where t.userId = :userId
    and t.revokedAt is null
""")
    int revokeAllByUserIdAndRevokedAtIsNull(@Param("userId") UUID userId);
}
