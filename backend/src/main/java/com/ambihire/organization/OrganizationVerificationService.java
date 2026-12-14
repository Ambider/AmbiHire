package com.ambihire.organization;

import com.ambihire.audit.AuditService;
import com.ambihire.common.BadRequestException;
import com.ambihire.common.ResourceNotFoundException;
import com.ambihire.notifications.NotificationService;
import com.ambihire.resumes.StorageService;
import com.ambihire.security.CurrentUser;
import org.apache.tika.Tika;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

/**
 * Explainable organisation verification. Layers are deliberately separate:
 * business email ownership, domain evidence, optional registry lookup, and risk assessment.
 * Automated approval only happens when the configured policy has strong evidence; otherwise
 * the case is put UNDER_REVIEW for a Super Admin.
 */
@Service
public class OrganizationVerificationService {
    private final OrganizationRepository organizations;
    private final OrganizationMemberRepository members;
    private final OrganizationVerificationRepository verifications;
    private final OrganizationVerificationDocumentRepository documents;
    private final OrganizationAccessService access;
    private final OrganizationDomainService domainService;
    private final DnsTxtVerifier dnsTxtVerifier;
    private final ObjectProvider<OrganizationVerificationProvider> providers;
    private final StorageService storage;
    private final NotificationService notifications;
    private final AuditService audit;
    private final CurrentUser currentUser;
    private final SecureRandom secureRandom = new SecureRandom();
    private final Tika tika = new Tika();

    @Value("${ambihire.organization.verification.auto-approve-enabled:true}") private boolean autoApproveEnabled;
    @Value("${ambihire.organization.verification.auto-approve-exact-domain:true}") private boolean autoApproveExactDomain;
    @Value("${ambihire.organization.verification.require-dns:false}") private boolean requireDns;
    @Value("${ambihire.storage.max-file-size-mb:10}") private long maxFileSizeMb;

    public OrganizationVerificationService(OrganizationRepository organizations, OrganizationMemberRepository members,
                                           OrganizationVerificationRepository verifications,
                                           OrganizationVerificationDocumentRepository documents,
                                           OrganizationAccessService access, OrganizationDomainService domainService,
                                           DnsTxtVerifier dnsTxtVerifier,
                                           ObjectProvider<OrganizationVerificationProvider> providers,
                                           StorageService storage, NotificationService notifications,
                                           AuditService audit, CurrentUser currentUser) {
        this.organizations = organizations;
        this.members = members;
        this.verifications = verifications;
        this.documents = documents;
        this.access = access;
        this.domainService = domainService;
        this.dnsTxtVerifier = dnsTxtVerifier;
        this.providers = providers;
        this.storage = storage;
        this.notifications = notifications;
        this.audit = audit;
        this.currentUser = currentUser;
    }

    // ------------------------------------------------------------------ read

    @Transactional(readOnly = true)
    public OrganizationDtos.VerificationStatusResponse status(UUID organizationId) {
        access.requireAccess(organizationId, OrganizationPermission.ORGANIZATION_READ);
        Organization organization = requireOrganization(organizationId);
        return statusResponse(organization);
    }

    // ------------------------------------------------------------------ evaluate / submit

    @Transactional
    @CacheEvict(cacheNames = "publishedJobs", allEntries = true)
    public OrganizationDtos.VerificationStatusResponse submit(UUID organizationId, String notes) {
        OrganizationContext context = access.requireAccess(organizationId, OrganizationPermission.ORGANIZATION_VERIFY);
        Organization organization = context.organization();
        return evaluate(organization, context.userId(), notes, true);
    }

    /** Re-evaluate evidence after an OTP/domain step. Called internally, without a permission check. */
    @Transactional
    public OrganizationDtos.VerificationStatusResponse evaluateEvidence(Organization organization, UUID actor, String notes) {
        return evaluate(organization, actor, notes, false);
    }

    private OrganizationDtos.VerificationStatusResponse evaluate(Organization organization, UUID actor,
                                                                  String notes, boolean submitted) {
        Assessment assessment = assess(organization);

        OrganizationVerification verification = new OrganizationVerification();
        verification.setOrganizationId(organization.getId());
        verification.setStatus(assessment.status());
        verification.setSubmittedBy(submitted ? actor : null);
        verification.setEvidenceSummary(assessment.evidenceSummary());
        verification.setRiskLevel(assessment.riskLevel());
        verification.setRiskFactors(String.join(",", assessment.factors()));
        verification.setRecommendation(assessment.recommendation());
        verification.setDecisionNotes(notes);
        verification = verifications.save(verification);

        boolean protectedState = organization.getVerificationStatus() == VerificationStatus.SUSPENDED
                || organization.getVerificationStatus() == VerificationStatus.REJECTED;
        organization.setRiskLevel(assessment.riskLevel());
        organization.setVerificationNotes(assessment.evidenceSummary());
        if (!protectedState) {
            organization.setVerificationStatus(assessment.status());
        }
        organizations.save(organization);

        audit.recordForOrganization(organization.getId(), actor,
                submitted ? "ORGANIZATION_VERIFICATION_SUBMITTED" : "ORGANIZATION_VERIFICATION_EVALUATED",
                "ORGANIZATION", organization.getId(), assessment.evidenceSummary());
        return statusResponse(organization, verification);
    }

    // ------------------------------------------------------------------ domain ownership (DNS TXT)

    @Transactional
    public OrganizationDtos.DomainChallengeResponse initiateDomainVerification(UUID organizationId) {
        OrganizationContext context = access.requireAccess(organizationId, OrganizationPermission.ORGANIZATION_VERIFY);
        Organization organization = context.organization();
        String domain = domainService.websiteDomain(organization.getWebsite());
        if (domain == null) throw new BadRequestException("Add a valid organisation website before starting domain verification");

        byte[] bytes = new byte[24];
        secureRandom.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        organization.setDomainVerificationTokenHash(sha256(token));
        organizations.save(organization);
        audit.recordForOrganization(organizationId, context.userId(), "ORGANIZATION_DOMAIN_VERIFICATION_INITIATED",
                "ORGANIZATION", organizationId, "domain=" + domain);
        return new OrganizationDtos.DomainChallengeResponse(domain, "_ambihire-verification." + domain, "TXT", token,
                "Create a DNS TXT record with the value '" + token + "', then call the verify endpoint.");
    }

    @Transactional
    @CacheEvict(cacheNames = "publishedJobs", allEntries = true)
    public OrganizationDtos.VerificationStatusResponse verifyDomain(UUID organizationId) {
        OrganizationContext context = access.requireAccess(organizationId, OrganizationPermission.ORGANIZATION_VERIFY);
        Organization organization = context.organization();
        if (organization.getDomainVerificationTokenHash() == null) {
            throw new BadRequestException("Start domain verification to obtain a TXT token first");
        }
        String domain = domainService.websiteDomain(organization.getWebsite());
        if (domain == null) throw new BadRequestException("Organisation website is missing or invalid");

        List<String> records = dnsTxtVerifier.lookupTxt(domain);
        String storedHash = organization.getDomainVerificationTokenHash();
        boolean matched = records.stream()
                .map(record -> record.replace("\"", "").trim())
                .anyMatch(candidate -> MessageDigest.isEqual(
                        storedHash.getBytes(StandardCharsets.UTF_8),
                        sha256(candidate).getBytes(StandardCharsets.UTF_8)));
        if (!matched) {
            audit.recordForOrganization(organizationId, context.userId(), "ORGANIZATION_DOMAIN_VERIFICATION_FAILED",
                    "ORGANIZATION", organizationId, "domain=" + domain);
            throw new BadRequestException("No matching DNS TXT record was found for " + domain);
        }
        organization.setDomainVerified(true);
        organization.setDomainVerifiedAt(Instant.now());
        organization.setDomainVerificationTokenHash(null);
        organizations.save(organization);
        audit.recordForOrganization(organizationId, context.userId(), "ORGANIZATION_DOMAIN_VERIFIED",
                "ORGANIZATION", organizationId, "domain=" + domain);
        return evaluateEvidence(organization, context.userId(), "DNS TXT domain ownership verified");
    }

    // ------------------------------------------------------------------ documents

    @Transactional
    public OrganizationDtos.VerificationDocumentResponse uploadDocument(UUID organizationId, String documentType,
                                                                        MultipartFile file) {
        OrganizationContext context = access.requireAccess(organizationId, OrganizationPermission.ORGANIZATION_VERIFY);
        if (documentType == null || documentType.isBlank()) {
            throw new BadRequestException("Document type is required");
        }
        if (file == null || file.isEmpty()) throw new BadRequestException("No document uploaded");
        if (file.getSize() > maxFileSizeMb * 1024L * 1024L) throw new BadRequestException("File exceeds maximum upload size");

        String original = file.getOriginalFilename() == null ? "document"
                : java.nio.file.Path.of(file.getOriginalFilename()).getFileName().toString();
        String lower = original.toLowerCase(Locale.ROOT);
        String extension = lower.endsWith(".pdf") ? ".pdf"
                : lower.endsWith(".png") ? ".png"
                : lower.endsWith(".jpg") || lower.endsWith(".jpeg") ? ".jpg" : null;
        if (extension == null) throw new BadRequestException("Only PDF, PNG and JPEG verification documents are supported");
        try {
            byte[] bytes = file.getBytes();
            String detected = tika.detect(bytes);
            boolean allowed = detected.equalsIgnoreCase("application/pdf")
                    || detected.startsWith("image/");
            if (!allowed) throw new BadRequestException("File content does not match a supported document type");
            String storageKey = storage.store(bytes, extension);
            OrganizationVerificationDocument document = new OrganizationVerificationDocument();
            document.setOrganizationId(organizationId);
            document.setDocumentType(documentType.trim().toUpperCase(Locale.ROOT));
            document.setOriginalFilename(original);
            document.setStorageKey(storageKey);
            document.setContentType(detected);
            document.setSizeBytes(file.getSize());
            document.setUploadedBy(context.userId());
            document = documents.save(document);
            audit.recordForOrganization(organizationId, context.userId(), "ORGANIZATION_VERIFICATION_DOCUMENT_UPLOADED",
                    "ORGANIZATION_VERIFICATION_DOCUMENT", document.getId(), document.getDocumentType());
            return new OrganizationDtos.VerificationDocumentResponse(document.getId(), document.getDocumentType(),
                    document.getOriginalFilename(), document.getContentType(), document.getSizeBytes(), document.getCreatedAt());
        } catch (IOException ex) {
            throw new BadRequestException("Unable to store verification document");
        }
    }

    @Transactional(readOnly = true)
    public List<OrganizationDtos.VerificationDocumentResponse> documents(UUID organizationId) {
        access.requireAccess(organizationId, OrganizationPermission.ORGANIZATION_READ);
        return documents.findByOrganizationIdOrderByCreatedAtDesc(organizationId).stream()
                .map(d -> new OrganizationDtos.VerificationDocumentResponse(d.getId(), d.getDocumentType(),
                        d.getOriginalFilename(), d.getContentType(), d.getSizeBytes(), d.getCreatedAt()))
                .toList();
    }

    // ------------------------------------------------------------------ Super Admin review

    @Transactional(readOnly = true)
    public Page<OrganizationDtos.VerificationCaseListResponse> pendingCases(int page, int size) {
        access.requirePlatformAdmin();
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100),
                Sort.by(Sort.Direction.ASC, "createdAt"));
        return verifications.findByStatusOrderByCreatedAtDesc(VerificationStatus.UNDER_REVIEW, pageable)
                .map(v -> {
                    Organization org = organizations.findById(v.getOrganizationId()).orElse(null);
                    return new OrganizationDtos.VerificationCaseListResponse(v.getId(), v.getOrganizationId(),
                            org == null ? null : org.getName(), v.getStatus(), v.getRiskLevel(),
                            v.getRecommendation(), v.getCreatedAt());
                });
    }

    @Transactional
    @CacheEvict(cacheNames = "publishedJobs", allEntries = true)
    public OrganizationDtos.VerificationStatusResponse approve(UUID organizationId, String notes) {
        return decide(organizationId, VerificationStatus.VERIFIED, notes, "ORGANIZATION_APPROVED");
    }

    @Transactional
    @CacheEvict(cacheNames = "publishedJobs", allEntries = true)
    public OrganizationDtos.VerificationStatusResponse reject(UUID organizationId, String notes) {
        return decide(organizationId, VerificationStatus.REJECTED, notes, "ORGANIZATION_REJECTED");
    }

    @Transactional
    @CacheEvict(cacheNames = "publishedJobs", allEntries = true)
    public OrganizationDtos.VerificationStatusResponse markUnderReview(UUID organizationId, String notes) {
        return decide(organizationId, VerificationStatus.UNDER_REVIEW, notes, "ORGANIZATION_UNDER_REVIEW");
    }

    @Transactional
    @CacheEvict(cacheNames = "publishedJobs", allEntries = true)
    public OrganizationDtos.VerificationStatusResponse suspend(UUID organizationId, String reason) {
        access.requirePlatformAdmin();
        Organization organization = requireOrganization(organizationId);
        organization.setVerificationStatus(VerificationStatus.SUSPENDED);
        organization.setSuspendedReason(reason);
        organization.setSuspendedAt(Instant.now());
        organizations.save(organization);
        notifyOwners(organization, "Organisation suspended",
                "Your organisation has been suspended by the AmbiHire platform. Reason: " + reason);
        audit.recordForOrganization(organizationId, currentUser.optionalId().orElse(null),
                "ORGANIZATION_SUSPENDED", "ORGANIZATION", organizationId, reason);
        return statusResponse(organization);
    }

    @Transactional
    @CacheEvict(cacheNames = "publishedJobs", allEntries = true)
    public OrganizationDtos.VerificationStatusResponse reinstate(UUID organizationId, String notes) {
        access.requirePlatformAdmin();
        Organization organization = requireOrganization(organizationId);
        organization.setVerificationStatus(VerificationStatus.UNDER_REVIEW);
        organization.setSuspendedReason(null);
        organization.setSuspendedAt(null);
        organizations.save(organization);
        audit.recordForOrganization(organizationId, currentUser.optionalId().orElse(null),
                "ORGANIZATION_REINSTATED", "ORGANIZATION", organizationId, notes);
        return statusResponse(organization);
    }

    private OrganizationDtos.VerificationStatusResponse decide(UUID organizationId, VerificationStatus status,
                                                                String notes, String auditAction) {
        access.requirePlatformAdmin();
        Organization organization = requireOrganization(organizationId);
        OrganizationVerification review = verifications.findFirstByOrganizationIdOrderByCreatedAtDesc(organizationId)
                .orElseGet(() -> {
                    OrganizationVerification v = new OrganizationVerification();
                    v.setOrganizationId(organizationId);
                    return v;
                });
        review.setStatus(status);
        review.setReviewedBy(currentUser.id());
        review.setReviewedAt(Instant.now());
        review.setDecisionNotes(notes);
        review = verifications.save(review);

        organization.setVerificationStatus(status);
        if (status == VerificationStatus.REJECTED) {
            organization.setVerificationNotes(notes);
        }
        organizations.save(organization);

        notifyOwners(organization, "Organisation verification " + status.name().toLowerCase(Locale.ROOT),
                "Your organisation verification status is now " + status.name() + ".");
        audit.recordForOrganization(organizationId, currentUser.id(), auditAction, "ORGANIZATION", organizationId, notes);
        return statusResponse(organization, review);
    }

    // ------------------------------------------------------------------ assessment

    private Assessment assess(Organization organization) {
        List<String> factors = new ArrayList<>();
        RiskLevel risk = RiskLevel.LOW;

        boolean emailVerified = organization.getEmailVerificationStatus() == EmailVerificationStatus.VERIFIED;
        if (!emailVerified) {
            factors.add("BUSINESS_EMAIL_NOT_VERIFIED");
            risk = max(risk, RiskLevel.MEDIUM);
        }

        DomainAssessment domainEvidence = domainService.assess(organization.getOfficialEmail(), organization.getWebsite());
        factors.add("DOMAIN_" + domainEvidence.relation().name());
        switch (domainEvidence.relation()) {
            case MISMATCH, LOOKALIKE, INVALID -> risk = max(risk, RiskLevel.HIGH);
            case PUBLIC_EMAIL, MISSING_WEBSITE -> risk = max(risk, RiskLevel.MEDIUM);
            default -> { }
        }
        if (organization.getOfficialEmail() != null && domainEvidence.relation() == DomainAssessment.DomainRelation.PUBLIC_EMAIL
                && domainEvidence.websiteDomain() == null) {
            factors.add("PUBLIC_EMAIL_WITHOUT_WEBSITE");
            risk = max(risk, RiskLevel.HIGH);
        }
        if (organization.isDomainVerified()) {
            factors.add("DNS_DOMAIN_VERIFIED");
        } else if (domainEvidence.sameBusinessDomain()) {
            factors.add("DNS_DOMAIN_NOT_VERIFIED");
            if (requireDns) risk = max(risk, RiskLevel.MEDIUM);
        }

        boolean duplicateConflict = false;
        if (domainEvidence.emailDomain() != null) {
            long sameDomain = organizations.findByOfficialEmailDomain(domainEvidence.emailDomain()).stream()
                    .filter(other -> !other.getId().equals(organization.getId()))
                    .filter(other -> other.getOfficialEmail() != null
                            && domainService.emailDomain(other.getOfficialEmail()) != null
                            && domainService.emailDomain(other.getOfficialEmail()).equals(domainEvidence.emailDomain()))
                    .count();
            if (sameDomain > 0) {
                factors.add("DUPLICATE_EMAIL_DOMAIN");
                duplicateConflict = true;
                risk = max(risk, RiskLevel.HIGH);
            }
        }
        if (organization.getRegistrationNumber() != null && !organization.getRegistrationNumber().isBlank()) {
            Optional<Organization> duplicateRegistration = organizations
                    .findByRegistrationNumberIgnoreCase(organization.getRegistrationNumber().trim())
                    .filter(other -> !other.getId().equals(organization.getId()));
            if (duplicateRegistration.isPresent()) {
                factors.add("DUPLICATE_REGISTRATION_NUMBER");
                duplicateConflict = true;
                risk = max(risk, RiskLevel.HIGH);
            }
        }

        OrganizationVerificationProvider provider = configuredProvider();
        String providerName = provider == null ? "none" : provider.name();
        if (provider == null) {
            factors.add("REGISTRY_NOT_CONFIGURED");
        } else if (organization.getRegistrationNumber() == null || organization.getRegistrationNumber().isBlank()) {
            factors.add("REGISTRATION_NUMBER_MISSING");
        } else {
            Optional<OrganizationVerificationProvider.BusinessRegistryRecord> record =
                    provider.lookup(organization.getRegistrationNumber(), "IN");
            if (record.isPresent() && isActiveRegistryStatus(record.get().status())) {
                factors.add("REGISTRY_MATCH");
            } else if (record.isPresent()) {
                factors.add("REGISTRY_INACTIVE_STATUS");
                risk = max(risk, RiskLevel.HIGH);
            } else {
                factors.add("REGISTRY_NOT_FOUND");
                risk = max(risk, RiskLevel.HIGH);
            }
        }

        boolean strongDomainEvidence = organization.isDomainVerified()
                || (autoApproveExactDomain && domainEvidence.sameBusinessDomain());
        boolean autoApprove = autoApproveEnabled
                && emailVerified
                && strongDomainEvidence
                && !duplicateConflict
                && risk != RiskLevel.HIGH
                && domainEvidence.relation() != DomainAssessment.DomainRelation.PUBLIC_EMAIL;

        VerificationStatus status = autoApprove ? VerificationStatus.VERIFIED : VerificationStatus.UNDER_REVIEW;
        String recommendation = autoApprove ? "AUTO_APPROVE" : "MANUAL_REVIEW";
        String evidence = "emailVerified=" + emailVerified
                + "; domain=" + domainEvidence.relation().name()
                + "; websiteDomain=" + domainEvidence.websiteDomain()
                + "; dnsVerified=" + organization.isDomainVerified()
                + "; registryProvider=" + providerName
                + "; risk=" + risk.name()
                + "; factors=" + String.join(",", factors);
        return new Assessment(status, risk, recommendation, evidence, factors);
    }

    private OrganizationVerificationProvider configuredProvider() {
        return providers.orderedStream()
                .filter(OrganizationVerificationProvider::configured)
                .findFirst()
                .orElse(null);
    }

    private boolean isActiveRegistryStatus(String status) {
        if (status == null) return false;
        String normalized = status.trim().toUpperCase(Locale.ROOT);
        return normalized.equals("ACTIVE") || normalized.equals("APPROVED") || normalized.equals("REGISTERED");
    }

    private RiskLevel max(RiskLevel a, RiskLevel b) {
        return a.ordinal() >= b.ordinal() ? a : b;
    }

    // ------------------------------------------------------------------ helpers

    private Organization requireOrganization(UUID organizationId) {
        return organizations.findById(organizationId)
                .orElseThrow(() -> new ResourceNotFoundException("Organisation not found"));
    }

    private OrganizationDtos.VerificationStatusResponse statusResponse(Organization organization) {
        OrganizationVerification latest = verifications.findFirstByOrganizationIdOrderByCreatedAtDesc(organization.getId())
                .orElse(null);
        return statusResponse(organization, latest);
    }

    private OrganizationDtos.VerificationStatusResponse statusResponse(Organization organization,
                                                                        OrganizationVerification latest) {
        OrganizationDtos.VerificationCaseResponse latestCase = latest == null ? null
                : new OrganizationDtos.VerificationCaseResponse(latest.getId(), latest.getStatus(), latest.getRiskLevel(),
                latest.getRecommendation(), latest.getEvidenceSummary(), latest.getRiskFactors(),
                latest.getReviewedAt(), latest.getDecisionNotes(), latest.getCreatedAt());
        return new OrganizationDtos.VerificationStatusResponse(organization.getId(),
                organization.getVerificationStatus(), organization.getEmailVerificationStatus(),
                organization.getEmailVerifiedAt(), organization.isDomainVerified(), organization.getDomainVerifiedAt(),
                organization.getRiskLevel(), organization.getVerificationNotes(), organization.getSuspendedReason(),
                organization.getSuspendedAt(), latestCase);
    }

    private void notifyOwners(Organization organization, String title, String message) {
        members.findByOrganizationIdAndStatusOrderByCreatedAtAsc(organization.getId(), MembershipStatus.ACTIVE).stream()
                .filter(m -> m.getRole() == OrganizationRole.OWNER)
                .forEach(m -> notifications.create(m.getUserId(), organization.getId(), title, message,
                        "ORGANIZATION_VERIFICATION", "ORGANIZATION", organization.getId()));
    }

    private String sha256(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return java.util.HexFormat.of().formatHex(digest);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to hash verification token", ex);
        }
    }

    private record Assessment(VerificationStatus status, RiskLevel riskLevel, String recommendation,
                              String evidenceSummary, List<String> factors) { }
}
