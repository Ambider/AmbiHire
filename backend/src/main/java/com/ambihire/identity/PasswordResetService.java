
package com.ambihire.identity;

import com.ambihire.common.BadRequestException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;

@Service
@Slf4j
@RequiredArgsConstructor
public class PasswordResetService {

    private final UserRepository users;
    private final PasswordResetRepository resetTokens;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordEncoder passwordEncoder;
    private final PasswordResetEmailDispatcher emailDispatcher;
//    private final PasswordResetEmailDispatcher passwordResetEmailDispatcher;

    private final SecureRandom random = new SecureRandom();

    private static final int TOKEN_BYTES = 32;
    private static final int TOKEN_EXPIRY_MINUTES = 30;
    private static final int MIN_PASSWORD_LENGTH = 10;
    private static final int MAX_PASSWORD_LENGTH = 72;

    /**
     * Request password reset.
     * Generates a secure random token and sends it to the user's email.
     */
    @Transactional
    public void requestReset(String emailAddress) {

        log.info("[PASSWORD_RESET] Password reset request initiated");

        if (emailAddress == null || emailAddress.isBlank()) {
            log.warn("[PASSWORD_RESET] Empty email address received");
            return;
        }

        users.findByEmailIgnoreCase(emailAddress.trim())
                .filter(User::isActive)
                .ifPresentOrElse(user -> {

                    log.info(
                            "[PASSWORD_RESET] Active user found. User ID: {}",
                            user.getId()
                    );

                    // Invalidate previous unused reset tokens
                    Instant now = Instant.now();

                    var existingTokens =
                            resetTokens.findAllByUserIdAndUsedAtIsNull(
                                    user.getId()
                            );

                    existingTokens.forEach(token -> token.setUsedAt(now));

                    if (!existingTokens.isEmpty()) {
                        resetTokens.saveAll(existingTokens);

                        log.info(
                                "[PASSWORD_RESET] Previous reset tokens invalidated. Count: {}",
                                existingTokens.size()
                        );
                    }

                    // Generate secure random token
                    byte[] bytes = new byte[TOKEN_BYTES];
                    random.nextBytes(bytes);

                    String rawToken = Base64.getUrlEncoder()
                            .withoutPadding()
                            .encodeToString(bytes);

                    // Store only SHA-256 hash in database
                    String tokenHash = hash(rawToken);

                    PasswordResetToken token =
                            new PasswordResetToken();

                    token.setUserId(user.getId());
                    token.setTokenHash(tokenHash);
                    token.setExpiresAt(
                            Instant.now().plus(
                                    TOKEN_EXPIRY_MINUTES,
                                    ChronoUnit.MINUTES
                            )
                    );

                    resetTokens.saveAndFlush(token);

                    log.info(
                            "[PASSWORD_RESET] New reset token saved. Token ID: {}, User ID: {}, ExpiresAt: {}",
                            token.getId(),
                            user.getId(),
                            token.getExpiresAt()
                    );

                    // Send ORIGINAL raw token through email
                    // Never send the SHA-256 hash.
                    emailDispatcher.dispatch(
                            user.getEmail(),
                            rawToken
                    );

                    log.info(
                            "[PASSWORD_RESET] Reset email dispatched. User ID: {}",
                            user.getId()
                    );

                }, () -> log.info(
                        "[PASSWORD_RESET] No active account found for supplied email"
                ));

        // Do not reveal whether an email address is registered.
        log.info("[PASSWORD_RESET] Request processing completed");
    }

    /**
     * Reset password using the original raw reset token.
     */
    @Transactional
    public void resetPassword(String rawToken, String newPassword) {

        log.info("[PASSWORD_RESET] Password reset request received");

        // 1. Validate raw token
        if (rawToken == null || rawToken.isBlank()) {

            log.warn("[PASSWORD_RESET] Failed: Raw token is null or blank");

            throw new BadCredentialsException(
                    "Password reset token is invalid"
            );
        }

        log.info("[PASSWORD_RESET] Raw token validation successful");

        // 2. Validate new password
        if (newPassword == null
                || newPassword.length() < MIN_PASSWORD_LENGTH
                || newPassword.length() > MAX_PASSWORD_LENGTH) {

            log.warn(
                    "[PASSWORD_RESET] Failed: Password length validation failed. Length: {}",
                    newPassword == null ? "null" : newPassword.length()
            );

            throw new BadRequestException(
                    "Password must be between 10 and 72 characters"
            );
        }

        log.info("[PASSWORD_RESET] New password validation successful");

        // 3. Hash the original raw token
        String tokenHash = hash(rawToken);

        log.info(
                "[PASSWORD_RESET] Token hash generated. Hash length: {}",
                tokenHash.length()
        );

        // 4. Find unused reset token
        PasswordResetToken token = resetTokens
                .findByTokenHashAndUsedAtIsNull(tokenHash)
                .orElseThrow(() -> {

                    log.warn(
                            "[PASSWORD_RESET] Failed: Token not found or already used"
                    );

                    return new BadCredentialsException(
                            "Password reset token is invalid or already used"
                    );
                });

        log.info(
                "[PASSWORD_RESET] Valid unused token found. Token ID: {}, User ID: {}",
                token.getId(),
                token.getUserId()
        );

        // 5. Validate token expiration
        Instant now = Instant.now();

        log.info(
                "[PASSWORD_RESET] Checking expiration. ExpiresAt: {}, CurrentTime: {}",
                token.getExpiresAt(),
                now
        );

        if (token.getExpiresAt() == null
                || !token.getExpiresAt().isAfter(now)) {

            log.warn(
                    "[PASSWORD_RESET] Failed: Token expired. Token ID: {}",
                    token.getId()
            );

            throw new BadCredentialsException(
                    "Password reset token has expired"
            );
        }

        log.info("[PASSWORD_RESET] Token expiration validation successful");

        // 6. Find active user
        log.info(
                "[PASSWORD_RESET] Fetching user. User ID: {}",
                token.getUserId()
        );

        User user = users.findById(token.getUserId())
                .filter(User::isActive)
                .orElseThrow(() -> {

                    log.warn(
                            "[PASSWORD_RESET] Failed: User not found or inactive. User ID: {}",
                            token.getUserId()
                    );

                    return new BadCredentialsException(
                            "Account is unavailable"
                    );
                });

        log.info(
                "[PASSWORD_RESET] Active user found. User ID: {}",
                user.getId()
        );

        // 7. Mark reset token as used
        token.setUsedAt(now);
        resetTokens.save(token);

        log.info(
                "[PASSWORD_RESET] Reset token marked as used. Token ID: {}",
                token.getId()
        );

        // 8. Update password
        user.setPasswordHash(
                passwordEncoder.encode(newPassword)
        );

        users.save(user);

        log.info(
                "[PASSWORD_RESET] Password updated successfully. User ID: {}",
                user.getId()
        );

        // 9. Revoke all active refresh tokens
        int revokedCount =
                refreshTokens.revokeAllByUserIdAndRevokedAtIsNull(
                        user.getId()
                );

        log.info(
                "[PASSWORD_RESET] Refresh tokens revoked. User ID: {}, Count: {}",
                user.getId(),
                revokedCount
        );

        log.info(
                "[PASSWORD_RESET] Password reset completed successfully. User ID: {}",
                user.getId()
        );
    }

    /**
     * Generate SHA-256 hexadecimal hash.
     */
    private String hash(String value) {

        try {

            byte[] digest = MessageDigest
                    .getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8));

            return HexFormat.of().formatHex(digest);

        } catch (NoSuchAlgorithmException ex) {

            log.error(
                    "[PASSWORD_RESET] SHA-256 algorithm unavailable",
                    ex
            );

            throw new IllegalStateException(
                    "Unable to hash password reset token",
                    ex
            );
        }
    }
}
