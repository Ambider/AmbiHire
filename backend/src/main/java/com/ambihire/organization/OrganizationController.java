package com.ambihire.organization;

import com.ambihire.common.ApiResponse;
import com.ambihire.common.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/organizations")
@Tag(name = "Organisations", description = "Organisation registration, profile, membership, verification and invitations")
public class OrganizationController {
    private final OrganizationService service;
    private final OrganizationInvitationService invitationService;
    private final OrganizationJoinRequestService joinRequestService;
    private final OrganizationVerificationService verificationService;
    private final OrganizationOtpService otpService;

    public OrganizationController(OrganizationService service, OrganizationInvitationService invitationService,
                                  OrganizationJoinRequestService joinRequestService,
                                  OrganizationVerificationService verificationService,
                                  OrganizationOtpService otpService) {
        this.service = service;
        this.invitationService = invitationService;
        this.joinRequestService = joinRequestService;
        this.verificationService = verificationService;
        this.otpService = otpService;
    }

    // ------------------------------------------------------------------ registration (public or authenticated)

    @PostMapping("/register")
    @Operation(summary = "Register an organisation; the first user becomes OWNER and a business-email OTP is sent")
    public ApiResponse<OrganizationDtos.RegistrationResponse> register(
            @Valid @RequestBody OrganizationDtos.RegisterOrganizationRequest request) {
        return ApiResponse.success("Organisation registered. Verify the business email to continue.", service.register(request));
    }

    // ------------------------------------------------------------------ legacy Super Admin APIs

    @PostMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Platform admin: create an organisation")
    public ApiResponse<OrganizationDtos.OrganizationResponse> create(
            @Valid @RequestBody OrganizationDtos.CreateOrganizationRequest request) {
        return ApiResponse.success("Organization created", service.create(request));
    }

    @GetMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Platform admin: list organisations")
    public ApiResponse<PageResponse<OrganizationDtos.OrganizationResponse>> list(
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        Page<OrganizationDtos.OrganizationResponse> result = service.list(Math.max(0, page), Math.max(1, size));
        return ApiResponse.success("Organizations loaded", PageResponse.from(result));
    }

    @PostMapping("/{organizationId}/staff")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Platform admin: provision an organisation member account")
    public ApiResponse<OrganizationService.IdentityStaffResponse> createStaff(@PathVariable UUID organizationId,
            @Valid @RequestBody OrganizationDtos.CreateStaffRequest request) {
        return ApiResponse.success("Organization staff user created", service.createStaff(organizationId, request));
    }

    // ------------------------------------------------------------------ self-service

    @GetMapping("/mine")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "List the current user's active organisation memberships")
    public ApiResponse<List<OrganizationDtos.MyOrganizationResponse>> mine() {
        return ApiResponse.success("Organisations loaded", service.mine());
    }

    @GetMapping("/{organizationId}")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Get organisation details (members only)")
    public ApiResponse<OrganizationDtos.OrganizationResponse> get(@PathVariable UUID organizationId) {
        return ApiResponse.success("Organisation loaded", service.get(organizationId));
    }

    @PutMapping("/{organizationId}")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Update organisation profile (OWNER/ADMIN)")
    public ApiResponse<OrganizationDtos.OrganizationResponse> update(@PathVariable UUID organizationId,
            @Valid @RequestBody OrganizationDtos.UpdateOrganizationRequest request) {
        return ApiResponse.success("Organisation updated", service.update(organizationId, request));
    }

    @PostMapping("/{organizationId}/activate")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Switch the active organisation and receive a re-scoped access token")
    public ApiResponse<OrganizationDtos.ActivationResponse> activate(@PathVariable UUID organizationId) {
        return ApiResponse.success("Active organisation switched", service.activate(organizationId));
    }

    // ------------------------------------------------------------------ membership

    @GetMapping("/{organizationId}/members")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<OrganizationDtos.MemberResponse>> members(@PathVariable UUID organizationId) {
        return ApiResponse.success("Members loaded", service.members(organizationId));
    }

    @PatchMapping("/{organizationId}/members/{memberId}")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Change a member role/status (OWNER/ADMIN, with escalation guards)")
    public ApiResponse<OrganizationDtos.MemberResponse> updateMember(@PathVariable UUID organizationId,
            @PathVariable UUID memberId, @Valid @RequestBody OrganizationDtos.UpdateMemberRequest request) {
        return ApiResponse.success("Membership updated", service.updateMember(organizationId, memberId, request));
    }

    @DeleteMapping("/{organizationId}/members/{memberId}")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<Void> removeMember(@PathVariable UUID organizationId, @PathVariable UUID memberId) {
        service.removeMember(organizationId, memberId);
        return ApiResponse.success("Membership removed", null);
    }

    // ------------------------------------------------------------------ invitations

    @PostMapping("/{organizationId}/invitations")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Invite a hiring manager or admin")
    public ApiResponse<OrganizationDtos.InvitationResponse> invite(@PathVariable UUID organizationId,
            @Valid @RequestBody OrganizationDtos.InviteMemberRequest request) {
        return ApiResponse.success("Invitation created", invitationService.invite(organizationId, request));
    }

    @GetMapping("/{organizationId}/invitations")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<PageResponse<OrganizationDtos.InvitationResponse>> invitations(@PathVariable UUID organizationId,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        Page<OrganizationDtos.InvitationResponse> result = invitationService.list(organizationId, page, size);
        return ApiResponse.success("Invitations loaded", PageResponse.from(result));
    }

    @DeleteMapping("/{organizationId}/invitations/{invitationId}")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<Void> revokeInvitation(@PathVariable UUID organizationId, @PathVariable UUID invitationId) {
        invitationService.revoke(organizationId, invitationId);
        return ApiResponse.success("Invitation revoked", null);
    }

    // ------------------------------------------------------------------ join requests

    @PostMapping("/{organizationId}/join-requests")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Request to join an organisation as HIRING_MANAGER")
    public ApiResponse<OrganizationDtos.JoinRequestResponse> requestToJoin(@PathVariable UUID organizationId,
            @Valid @RequestBody(required = false) OrganizationDtos.CreateJoinRequestRequest request) {
        return ApiResponse.success("Join request submitted", joinRequestService.create(organizationId, request));
    }

    @GetMapping("/{organizationId}/join-requests")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<PageResponse<OrganizationDtos.JoinRequestResponse>> joinRequests(@PathVariable UUID organizationId,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        Page<OrganizationDtos.JoinRequestResponse> result = joinRequestService.list(organizationId, page, size);
        return ApiResponse.success("Join requests loaded", PageResponse.from(result));
    }

    @PatchMapping("/{organizationId}/join-requests/{requestId}")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Approve or reject a join request (OWNER/ADMIN)")
    public ApiResponse<OrganizationDtos.JoinRequestResponse> reviewJoinRequest(@PathVariable UUID organizationId,
            @PathVariable UUID requestId, @Valid @RequestBody OrganizationDtos.ReviewJoinRequest request) {
        return ApiResponse.success("Join request reviewed", joinRequestService.review(organizationId, requestId, request));
    }

    // ------------------------------------------------------------------ verification

    @GetMapping("/{organizationId}/verification")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<OrganizationDtos.VerificationStatusResponse> verificationStatus(@PathVariable UUID organizationId) {
        return ApiResponse.success("Verification status loaded", verificationService.status(organizationId));
    }

    @PostMapping("/{organizationId}/verification/submit")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Submit verification evidence for automated assessment or manual review")
    public ApiResponse<OrganizationDtos.VerificationStatusResponse> submitVerification(@PathVariable UUID organizationId,
            @Valid @RequestBody(required = false) OrganizationDtos.SubmitVerificationRequest request) {
        return ApiResponse.success("Verification submitted", verificationService.submit(organizationId,
                request == null ? null : request.notes()));
    }

    @PostMapping("/{organizationId}/verification/email/send-otp")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Send a business-email OTP (hashed at rest, rate limited)")
    public ApiResponse<OrganizationDtos.EmailOtpChallengeResponse> sendEmailOtp(@PathVariable UUID organizationId) {
        return ApiResponse.success("Verification code sent", otpService.sendOtp(organizationId));
    }

    @PostMapping("/{organizationId}/verification/email/verify-otp")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Verify a business-email OTP (single use, attempt limited)")
    public ApiResponse<OrganizationDtos.VerificationStatusResponse> verifyEmailOtp(@PathVariable UUID organizationId,
            @Valid @RequestBody OrganizationDtos.VerifyEmailOtpRequest request) {
        return ApiResponse.success("Business email verified", otpService.verifyOtp(organizationId, request.otp()));
    }

    @PostMapping("/{organizationId}/verification/domain/initiate")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Start DNS TXT domain ownership verification")
    public ApiResponse<OrganizationDtos.DomainChallengeResponse> initiateDomain(@PathVariable UUID organizationId) {
        return ApiResponse.success("DNS verification token created", verificationService.initiateDomainVerification(organizationId));
    }

    @PostMapping("/{organizationId}/verification/domain/verify")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Check the DNS TXT record and re-evaluate verification")
    public ApiResponse<OrganizationDtos.VerificationStatusResponse> verifyDomain(@PathVariable UUID organizationId) {
        return ApiResponse.success("Domain verification evaluated", verificationService.verifyDomain(organizationId));
    }

    @PostMapping("/{organizationId}/verification/documents")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Upload a business verification document")
    public ApiResponse<OrganizationDtos.VerificationDocumentResponse> uploadDocument(@PathVariable UUID organizationId,
            @RequestParam("documentType") String documentType, @RequestPart("file") MultipartFile file) {
        return ApiResponse.success("Verification document uploaded",
                verificationService.uploadDocument(organizationId, documentType, file));
    }

    @GetMapping("/{organizationId}/verification/documents")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<OrganizationDtos.VerificationDocumentResponse>> documents(@PathVariable UUID organizationId) {
        return ApiResponse.success("Verification documents loaded", verificationService.documents(organizationId));
    }
}
