package com.ambihire.organization;

import com.ambihire.audit.AuditService;
import com.ambihire.common.BadRequestException;
import com.ambihire.common.ResourceNotFoundException;
import com.ambihire.common.TooManyRequestsException;
import com.ambihire.mail.EmailDeliveryService;
import com.ambihire.security.CurrentUser;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.CacheEvict;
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

/**
 * Business email OTP flow.
 *
 * <p>Security properties: cryptographically secure 6-digit codes, SHA-256 hash with a per-row salt
 * (plaintext never persisted or logged), 10-minute expiry, 5 verification attempts, 60-second
 * resend cooldown and a maximum of 5 sends per hour. Codes are single-use.</p>
 */
@Service
public class OrganizationOtpService {
    private static final Logger log = LoggerFactory.getLogger(OrganizationOtpService.class);

    private final OrganizationRepository organizations;
    private final OrganizationEmailOtpRepository otps;
    private final OrganizationAccessService access;
    private final OrganizationVerificationService verificationService;
    private final EmailDeliveryService email;
    private final AuditService audit;
    private final CurrentUser currentUser;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${ambihire.organization.otp.expiry-minutes:10}") private long expiryMinutes;
    @Value("${ambihire.organization.otp.resend-cooldown-seconds:60}") private long resendCooldownSeconds;
    @Value("${ambihire.organization.otp.max-sends-per-hour:5}") private long maxSendsPerHour;
    @Value("${ambihire.organization.otp.max-attempts:5}") private int maxAttempts;

    public OrganizationOtpService(OrganizationRepository organizations, OrganizationEmailOtpRepository otps,
                                  OrganizationAccessService access, OrganizationVerificationService verificationService,
                                  EmailDeliveryService email, AuditService audit, CurrentUser currentUser) {
        this.organizations = organizations;
        this.otps = otps;
        this.access = access;
        this.verificationService = verificationService;
        this.email = email;
        this.audit = audit;
        this.currentUser = currentUser;
    }

    /** Member-triggered OTP send (OWNER/ADMIN/HIRING_MANAGER may verify). */
    @Transactional
    public OrganizationDtos.EmailOtpChallengeResponse sendOtp(UUID organizationId) {
        OrganizationContext context = access.requireAccess(organizationId, OrganizationPermission.ORGANIZATION_VERIFY);
        return sendOtpInternal(context.organization(), context.userId());
    }

    /** Used during registration, before any authenticated context exists. */
    @Transactional
    public OrganizationDtos.EmailOtpChallengeResponse sendRegistrationOtp(Organization organization, UUID actor) {
        return sendOtpInternal(organization, actor);
    }

    private OrganizationDtos.EmailOtpChallengeResponse sendOtpInternal(Organization organization, UUID actor) {
        if (organization.getEmailVerificationStatus() == EmailVerificationStatus.VERIFIED) {
            throw new BadRequestException("Business email is already verified");
        }
        String target = organization.getOfficialEmail();
        if (target == null || target.isBlank()) {
            throw new BadRequestException("Set an official business email before requesting a verification code");
        }
        Instant now = Instant.now();
        otps.findFirstByOrganizationIdOrderByCreatedAtDesc(organization.getId()).ifPresent(latest -> {
            if (latest.getCreatedAt() == null) return;
            long seconds = ChronoUnit.SECONDS.between(latest.getCreatedAt(), now);
            if (seconds < resendCooldownSeconds) {
                throw new TooManyRequestsException("Please wait " + (resendCooldownSeconds - seconds)
                        + " seconds before requesting another code");
            }
        });
        long sentLastHour = otps.countByOrganizationIdAndCreatedAtAfter(organization.getId(), now.minus(1, ChronoUnit.HOURS));
        if (sentLastHour >= maxSendsPerHour) {
            throw new TooManyRequestsException("Too many verification codes requested. Try again later");
        }

        // Single active code: invalidate any previous unused code.
        otps.findFirstByOrganizationIdAndConsumedAtIsNullOrderByCreatedAtDesc(organization.getId())
                .ifPresent(previous -> {
                    previous.setConsumedAt(now);
                    otps.save(previous);
                });

        String otp = String.format("%06d", secureRandom.nextInt(1_000_000));
        String salt = randomToken(16);
        OrganizationEmailOtp entity = new OrganizationEmailOtp();
        entity.setOrganizationId(organization.getId());
        entity.setEmail(target);
        entity.setOtpSalt(salt);
        entity.setOtpHash(sha256(salt + ":" + otp));
        entity.setExpiresAt(now.plus(expiryMinutes, ChronoUnit.MINUTES));
        entity.setMaxAttempts(maxAttempts);
        entity.setAttempts(0);
        entity.setLastSentAt(now);
        entity = otps.save(entity);

        organization.setEmailVerificationStatus(EmailVerificationStatus.PENDING);
        organizations.save(organization);

        boolean delivery = email.isEnabled();
        try {
            email.send(target, "Verify your AmbiHire organisation email",
                    "Your AmbiHire verification code is " + otp + ". It expires in " + expiryMinutes
                            + " minutes. If you did not request this, ignore this email.");
        } catch (RuntimeException ex) {
            // Never log the OTP value. Delivery failure is surfaced to the caller as delivery=false.
            log.warn("Organisation OTP email delivery failed for organisation {}: {}", organization.getId(), ex.getMessage());
            delivery = false;
        }

        audit.recordForOrganization(organization.getId(), actor, "ORGANIZATION_EMAIL_OTP_SENT",
                "ORGANIZATION", organization.getId(), "email=" + maskEmail(target));
        return new OrganizationDtos.EmailOtpChallengeResponse(maskEmail(target), entity.getExpiresAt(),
                resendCooldownSeconds, delivery);
    }

    @Transactional
    @CacheEvict(cacheNames = "publishedJobs", allEntries = true)
    public OrganizationDtos.VerificationStatusResponse verifyOtp(UUID organizationId, String otp) {
        OrganizationContext context = access.requireAccess(organizationId, OrganizationPermission.ORGANIZATION_VERIFY);
        Organization organization = context.organization();
        if (otp == null || !otp.matches("\\d{4,12}")) {
            throw new BadRequestException("Enter the numeric verification code from the email");
        }
        OrganizationEmailOtp entity = otps
                .findFirstByOrganizationIdAndConsumedAtIsNullOrderByCreatedAtDesc(organizationId)
                .orElseThrow(() -> new BadRequestException("No active verification code. Request a new one"));
        if (entity.isExpired()) {
            entity.setConsumedAt(Instant.now());
            otps.save(entity);
            if (organization.getEmailVerificationStatus() != EmailVerificationStatus.VERIFIED) {
                organization.setEmailVerificationStatus(EmailVerificationStatus.EXPIRED);
                organizations.save(organization);
            }
            throw new BadRequestException("The verification code has expired. Request a new one");
        }
        if (entity.getAttempts() >= entity.getMaxAttempts()) {
            entity.setConsumedAt(Instant.now());
            otps.save(entity);
            throw new TooManyRequestsException("Too many incorrect attempts. Request a new verification code");
        }
        String expected = entity.getOtpHash();
        String actual = sha256(entity.getOtpSalt() + ":" + otp);
        boolean matches = MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8),
                actual.getBytes(StandardCharsets.UTF_8));
        entity.setAttempts(entity.getAttempts() + 1);
        if (!matches) {
            boolean exhausted = entity.getAttempts() >= entity.getMaxAttempts();
            if (exhausted) entity.setConsumedAt(Instant.now());
            otps.save(entity);
            audit.recordForOrganization(organizationId, context.userId(), "ORGANIZATION_EMAIL_OTP_FAILED",
                    "ORGANIZATION", organizationId, "attempts=" + entity.getAttempts());
            if (exhausted) {
                throw new TooManyRequestsException("Too many incorrect attempts. Request a new verification code");
            }
            throw new BadRequestException("Incorrect verification code");
        }
        entity.setConsumedAt(Instant.now());
        otps.save(entity);

        organization.setEmailVerificationStatus(EmailVerificationStatus.VERIFIED);
        organization.setEmailVerifiedAt(Instant.now());
        organizations.save(organization);
        audit.recordForOrganization(organizationId, context.userId(), "ORGANIZATION_EMAIL_VERIFIED",
                "ORGANIZATION", organizationId, "email=" + maskEmail(organization.getOfficialEmail()));
        return verificationService.evaluateEvidence(organization, context.userId(), "Business email OTP verified");
    }

    /** Only called internally for org registration; resolves the org by id without permission checks. */
    @Transactional
    public OrganizationDtos.EmailOtpChallengeResponse sendOtpForOrganization(UUID organizationId, UUID actor) {
        Organization organization = organizations.findById(organizationId)
                .orElseThrow(() -> new ResourceNotFoundException("Organisation not found"));
        return sendOtpInternal(organization, actor);
    }

    public String maskEmail(String email) {
        if (email == null) return null;
        int at = email.indexOf('@');
        if (at <= 0) return "***";
        String local = email.substring(0, at);
        String domain = email.substring(at);
        if (local.length() <= 2) return local.charAt(0) + "***" + domain;
        return local.charAt(0) + "***" + local.charAt(local.length() - 1) + domain;
    }

    private String randomToken(int bytes) {
        byte[] buffer = new byte[bytes];
        secureRandom.nextBytes(buffer);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(buffer);
    }

    private String sha256(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to hash verification code", ex);
        }
    }
}
