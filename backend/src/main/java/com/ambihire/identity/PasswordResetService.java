package com.ambihire.identity;

import com.ambihire.common.BadRequestException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;

@Service
public class PasswordResetService {
    private final UserRepository users;
    private final PasswordResetRepository resetTokens;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordEncoder passwordEncoder;
    private final PasswordResetEmailDispatcher emailDispatcher;
    private final SecureRandom random = new SecureRandom();

    public PasswordResetService(UserRepository users, PasswordResetRepository resetTokens,
                                 RefreshTokenRepository refreshTokens, PasswordEncoder passwordEncoder,
                                 PasswordResetEmailDispatcher emailDispatcher) {
        this.users = users;
        this.resetTokens = resetTokens;
        this.refreshTokens = refreshTokens;
        this.passwordEncoder = passwordEncoder;
        this.emailDispatcher = emailDispatcher;
    }

    @Transactional
    public void requestReset(String emailAddress) {
        users.findByEmailIgnoreCase(emailAddress.trim()).filter(User::isActive).ifPresent(user -> {
            resetTokens.findAllByUserIdAndUsedAtIsNull(user.getId()).forEach(token -> token.setUsedAt(Instant.now()));
            byte[] bytes = new byte[32];
            random.nextBytes(bytes);
            String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
            PasswordResetToken token = new PasswordResetToken();
            token.setUserId(user.getId());
            token.setTokenHash(hash(rawToken));
            token.setExpiresAt(Instant.now().plus(30, ChronoUnit.MINUTES));
            resetTokens.save(token);
            emailDispatcher.dispatch(user.getEmail(), rawToken);
        });
    }

    @Transactional
    public void resetPassword(String rawToken, String newPassword) {
        if (rawToken == null || rawToken.isBlank()) throw new BadCredentialsException("Password reset token is invalid");
        PasswordResetToken token = resetTokens.findByTokenHashAndUsedAtIsNull(hash(rawToken))
                .orElseThrow(() -> new BadCredentialsException("Password reset token is invalid or already used"));
        if (token.getExpiresAt().isBefore(Instant.now())) throw new BadCredentialsException("Password reset token has expired");
        User user = users.findById(token.getUserId()).filter(User::isActive)
                .orElseThrow(() -> new BadCredentialsException("Account is unavailable"));
        if (newPassword == null || newPassword.length() < 10 || newPassword.length() > 72) {
            throw new BadRequestException("Password must be between 10 and 72 characters");
        }
        token.setUsedAt(Instant.now());
        resetTokens.save(token);
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        users.save(user);
        refreshTokens.revokeAllByUserIdAndRevokedAtIsNull(user.getId());
    }

    private String hash(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to hash password reset token", ex);
        }
    }
}
