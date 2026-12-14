package com.ambihire.organization;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.io.Serializable;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class OrganizationDtos {
    private OrganizationDtos() {
    }

    // ---------------------------------------------------------------- legacy (Super Admin) DTOs

    public record CreateOrganizationRequest(@NotBlank @Size(max = 160) String name,
                                            @NotBlank @Size(max = 100) String slug,
                                            String plan) {
    }

    public record CreateStaffRequest(@NotBlank String name, @NotBlank @Email String email,
                                     @NotBlank @Size(min = 10, max = 72) String temporaryPassword,
                                     @NotBlank String role) {
    }

    // ---------------------------------------------------------------- registration / profile

    /**
     * Public organisation self-registration. When the caller is already authenticated the owner*
     * fields are ignored and the current user becomes OWNER. Otherwise a new account is created.
     */
    public record RegisterOrganizationRequest(@NotBlank @Size(max = 160) String name,
                                              @NotBlank @Size(max = 100) String slug,
                                              @NotBlank @Email @Size(max = 190) String officialEmail,
                                              @Size(max = 500) String website,
                                              @Size(max = 120) String industry,
                                              @Size(max = 40) String companySize,
                                              String description,
                                              @Size(max = 120) String registrationNumber,
                                              @Size(max = 700) String logoUrl,
                                              @Size(max = 140) String ownerName,
                                              @Email @Size(max = 190) String ownerEmail,
                                              @Size(min = 10, max = 72) String ownerPassword) {
    }

    public record UpdateOrganizationRequest(@Size(max = 160) String name,
                                            @Email @Size(max = 190) String officialEmail,
                                            @Size(max = 500) String website,
                                            @Size(max = 120) String industry,
                                            @Size(max = 40) String companySize,
                                            String description,
                                            @Size(max = 120) String registrationNumber,
                                            @Size(max = 700) String logoUrl) {
    }

    public record OrganizationResponse(UUID id, String name, String slug, String plan, boolean active,
                                       String officialEmail, String website, String industry,
                                       String companySize, String description, String registrationNumber,
                                       String logoUrl, VerificationStatus verificationStatus,
                                       EmailVerificationStatus emailVerificationStatus,
                                       boolean domainVerified, RiskLevel riskLevel, Instant createdAt)
            implements Serializable {
    }

    public record RegistrationResponse(OrganizationResponse organization, MemberResponse owner,
                                       VerificationStatusResponse verification) {
    }

    // ---------------------------------------------------------------- members

    public record MemberResponse(UUID id, UUID userId, String name, String email,
                                 OrganizationRole role, MembershipStatus status,
                                 Instant joinedAt, Instant createdAt) implements Serializable {
    }

    public record MyOrganizationResponse(UUID organizationId, String name, String slug,
                                          OrganizationRole role, VerificationStatus verificationStatus,
                                          boolean active) implements Serializable {
    }

    public record UpdateMemberRequest(OrganizationRole role, MembershipStatus status) {
    }

    // ---------------------------------------------------------------- invitations

    public record InviteMemberRequest(@NotBlank @Email @Size(max = 190) String email,
                                      OrganizationRole role) {
    }

    public record InvitationResponse(UUID id, UUID organizationId, String email, OrganizationRole role,
                                     OrganizationInvitationStatus status, Instant expiresAt,
                                     Instant acceptedAt, Instant createdAt) implements Serializable {
    }

    public record AcceptInvitationRequest(@NotBlank String token) {
    }

    public record InvitationAcceptanceResponse(UUID organizationId, UUID membershipId,
                                               OrganizationRole role, MembershipStatus status) {
    }

    // ---------------------------------------------------------------- join requests

    public record CreateJoinRequestRequest(@Size(max = 1000) String message) {
    }

    public record ReviewJoinRequest(@NotBlank String decision,
                                    @Size(max = 500) String note) {
    }

    public record JoinRequestResponse(UUID id, UUID organizationId, UUID userId, String userName,
                                      String userEmail, String message, JoinRequestStatus status,
                                      Instant reviewedAt, Instant createdAt) implements Serializable {
    }

    // ---------------------------------------------------------------- verification

    public record VerificationStatusResponse(UUID organizationId,
                                             VerificationStatus verificationStatus,
                                             EmailVerificationStatus emailVerificationStatus,
                                             Instant emailVerifiedAt,
                                             boolean domainVerified,
                                             Instant domainVerifiedAt,
                                             RiskLevel riskLevel,
                                             String verificationNotes,
                                             String suspendedReason,
                                             Instant suspendedAt,
                                             VerificationCaseResponse latestCase) implements Serializable {
    }

    public record VerificationCaseResponse(UUID id, VerificationStatus status, RiskLevel riskLevel,
                                           String recommendation, String evidenceSummary,
                                           String riskFactors, Instant reviewedAt,
                                           String decisionNotes, Instant createdAt) {
    }

    public record SubmitVerificationRequest(@Size(max = 2000) String notes) {
    }

    public record EmailOtpChallengeResponse(String email, Instant expiresAt, long resendAfterSeconds,
                                            boolean emailDeliveryEnabled) {
    }

    public record VerifyEmailOtpRequest(@NotBlank @Size(min = 4, max = 12) String otp) {
    }

    public record DomainChallengeResponse(String domain, String recordName, String recordType,
                                          String token, String instructions) {
    }

    public record UploadVerificationDocumentRequest(@NotBlank @Size(max = 60) String documentType) {
    }

    public record VerificationDocumentResponse(UUID id, String documentType, String originalFilename,
                                               String contentType, long sizeBytes, Instant createdAt) {
    }

    public record AdminDecisionRequest(@NotBlank @Size(max = 2000) String notes) {
    }

    public record VerificationCaseListResponse(UUID id, UUID organizationId, String organizationName,
                                               VerificationStatus status, RiskLevel riskLevel,
                                               String recommendation, Instant createdAt) {
    }

    public record ActivationResponse(String accessToken, long expiresIn, UUID organizationId,
                                     OrganizationRole role) {
    }

    public record Paginated<T>(List<T> content, int page, int size, long totalElements, int totalPages) {
    }
}
