package com.ambihire.organization;

import com.ambihire.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/organization-invitations")
@Tag(name = "Organisation invitations", description = "Accept an emailed invitation")
public class OrganizationInvitationController {
    private final OrganizationInvitationService service;

    public OrganizationInvitationController(OrganizationInvitationService service) {
        this.service = service;
    }

    @PostMapping("/accept")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Accept an organisation invitation; the authenticated email must match the invite")
    public ApiResponse<OrganizationDtos.InvitationAcceptanceResponse> accept(
            @Valid @RequestBody OrganizationDtos.AcceptInvitationRequest request) {
        return ApiResponse.success("Invitation accepted", service.accept(request.token()));
    }
}
