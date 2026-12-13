package com.ambihire.identity;

import com.ambihire.audit.AuditService;
import com.ambihire.candidates.CandidateProfile;
import com.ambihire.candidates.CandidateRepository;
import com.ambihire.common.ConflictException;
import com.ambihire.common.ResourceNotFoundException;
import com.ambihire.common.Role;
import com.ambihire.security.JwtService;
import org.springframework.beans.factory.annotation.Value;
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
import java.util.UUID;

@Service
public class AuthService {
    private final UserRepository users;
    private final CandidateRepository candidates;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuditService auditService;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${ambihire.security.jwt.refresh-token-days:7}") private long refreshDays;

    public AuthService(UserRepository users, CandidateRepository candidates, RefreshTokenRepository refreshTokens,
                       PasswordEncoder passwordEncoder, JwtService jwtService, AuditService auditService) {
        this.users = users;
        this.candidates = candidates;
        this.refreshTokens = refreshTokens;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.auditService = auditService;
    }

    @Transactional
    public IdentityDtos.RegisterResponse register(IdentityDtos.RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (users.existsByEmailIgnoreCase(email)) throw new ConflictException("An account with this email already exists");
        User user = new User();
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setPhone(request.phone());
        user.setRole(Role.CANDIDATE); // Public registration never accepts recruiter/admin roles.
        user.setActive(true);
        user = users.save(user);

        CandidateProfile candidate = new CandidateProfile();
        candidate.setUserId(user.getId());
        candidate.setName(user.getName());
        candidate.setEmail(user.getEmail());
        candidate.setPhone(user.getPhone());
        candidate.setCurrentStatus("APPLIED");
        candidate = candidates.save(candidate);
        auditService.record("USER_REGISTERED", "USER", user.getId(), "Candidate account created");
        return new IdentityDtos.RegisterResponse(user.getId(), candidate.getId(), user.getRole());
    }

    @Transactional
    public TokenPair login(IdentityDtos.LoginRequest request) {
        User user = users.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> new BadCredentialsException("Invalid credentials"));
        if (!user.isActive() || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BadCredentialsException("Invalid credentials");
        }
        return createTokenPair(user);
    }

    @Transactional
    public TokenPair refresh(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) throw new BadCredentialsException("Refresh token missing");
        RefreshToken stored = refreshTokens.findByTokenHashAndRevokedAtIsNull(hash(rawRefreshToken))
                .orElseThrow(() -> new BadCredentialsException("Refresh token is invalid"));
        if (stored.getExpiresAt().isBefore(Instant.now())) {
            stored.setRevokedAt(Instant.now());
            refreshTokens.save(stored);
            throw new BadCredentialsException("Refresh token has expired");
        }
        stored.setRevokedAt(Instant.now()); // Rotation: old refresh token cannot be reused.
        refreshTokens.save(stored);
        User user = users.findById(stored.getUserId()).filter(User::isActive)
                .orElseThrow(() -> new BadCredentialsException("User account is unavailable"));
        return createTokenPair(user);
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) return;
        refreshTokens.findByTokenHashAndRevokedAtIsNull(hash(rawRefreshToken)).ifPresent(token -> {
            token.setRevokedAt(Instant.now());
            refreshTokens.save(token);
        });
    }

    @Transactional(readOnly = true)
    public IdentityDtos.ProfileResponse profile(UUID userId) {
        User user = users.findById(userId).orElseThrow(() -> new ResourceNotFoundException("User not found"));
        UUID candidateId = candidates.findByUserId(userId).map(CandidateProfile::getId).orElse(null);
        return profileResponse(user, candidateId);
    }

    @Transactional
    public IdentityDtos.ProfileResponse updateProfile(UUID userId, IdentityDtos.UpdateProfileRequest request) {
        User user = users.findById(userId).orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (request.name() != null) user.setName(request.name().trim());
        if (request.phone() != null) user.setPhone(request.phone());
        if (request.profilePicture() != null) user.setProfilePicture(request.profilePicture());
        user = users.save(user);
        UUID candidateId = null;
        var candidate = candidates.findByUserId(userId);
        if (candidate.isPresent()) {
            CandidateProfile p = candidate.get();
            p.setName(user.getName());
            p.setPhone(user.getPhone());
            candidateId = p.getId();
            candidates.save(p);
        }
        auditService.record("PROFILE_UPDATED", "USER", userId, null);
        return profileResponse(user, candidateId);
    }

    @Transactional(readOnly = true)
    public User requireUser(UUID userId) {
        return users.findById(userId).orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private TokenPair createTokenPair(User user) {
        byte[] bytes = new byte[48];
        secureRandom.nextBytes(bytes);
        String rawRefresh = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        RefreshToken token = new RefreshToken();
        token.setUserId(user.getId());
        token.setTokenHash(hash(rawRefresh));
        token.setExpiresAt(Instant.now().plus(refreshDays, ChronoUnit.DAYS));
        refreshTokens.save(token);
        return new TokenPair(jwtService.createAccessToken(user), rawRefresh, jwtService.accessTokenLifetimeSeconds(),
                userSummary(user));
    }

    private IdentityDtos.UserSummary userSummary(User user) {
        UUID candidateId = candidates.findByUserId(user.getId()).map(CandidateProfile::getId).orElse(null);
        return new IdentityDtos.UserSummary(user.getId(), user.getName(), user.getEmail(), user.getRole().name(),
                candidateId, user.getOrganizationId());
    }

    private IdentityDtos.ProfileResponse profileResponse(User user, UUID candidateId) {
        return new IdentityDtos.ProfileResponse(user.getId(), user.getName(), user.getEmail(), user.getPhone(),
                user.getProfilePicture(), user.getRole().name(), user.getOrganizationId(), candidateId);
    }

    private String hash(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to hash refresh token", ex);
        }
    }

    public record TokenPair(String accessToken, String refreshToken, long expiresIn,
                            IdentityDtos.UserSummary user) {}
}
