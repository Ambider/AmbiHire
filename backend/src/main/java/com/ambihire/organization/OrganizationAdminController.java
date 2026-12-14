package com.ambihire.organization;

import com.ambihire.common.ApiResponse;
import com.ambihire.common.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

/** Platform-level (Super Admin) organisation verification review. */
@RestController
@RequestMapping("/api/admin/organizations")
@PreAuthorize("hasRole('SUPER_ADMIN')")
@Tag(name = "Organisation administration", description = "Super Admin verification review, approval, rejection and suspension")
public class OrganizationAdminController {
    private final OrganizationVerificationService service;

    public OrganizationAdminController(OrganizationVerificationService service) {
        this.service = service;
    }

    @GetMapping("/verification-cases")
    @Operation(summary = "List organisations awaiting manual verification")
    public ApiResponse<PageResponse<OrganizationDtos.VerificationCaseListResponse>> pending(
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        Page<OrganizationDtos.VerificationCaseListResponse> result = service.pendingCases(page, size);
        return ApiResponse.success("Verification cases loaded", PageResponse.from(result));
    }

    @PostMapping("/{organizationId}/verification/approve")
    public ApiResponse<OrganizationDtos.VerificationStatusResponse> approve(@PathVariable UUID organizationId,
            @Valid @RequestBody OrganizationDtos.AdminDecisionRequest request) {
        return ApiResponse.success("Organisation approved", service.approve(organizationId, request.notes()));
    }

    @PostMapping("/{organizationId}/verification/reject")
    public ApiResponse<OrganizationDtos.VerificationStatusResponse> reject(@PathVariable UUID organizationId,
            @Valid @RequestBody OrganizationDtos.AdminDecisionRequest request) {
        return ApiResponse.success("Organisation rejected", service.reject(organizationId, request.notes()));
    }

    @PostMapping("/{organizationId}/verification/under-review")
    public ApiResponse<OrganizationDtos.VerificationStatusResponse> underReview(@PathVariable UUID organizationId,
            @Valid @RequestBody OrganizationDtos.AdminDecisionRequest request) {
        return ApiResponse.success("Organisation marked under review", service.markUnderReview(organizationId, request.notes()));
    }

    @PostMapping("/{organizationId}/suspend")
    public ApiResponse<OrganizationDtos.VerificationStatusResponse> suspend(@PathVariable UUID organizationId,
            @Valid @RequestBody OrganizationDtos.AdminDecisionRequest request) {
        return ApiResponse.success("Organisation suspended", service.suspend(organizationId, request.notes()));
    }

    @PostMapping("/{organizationId}/reinstate")
    public ApiResponse<OrganizationDtos.VerificationStatusResponse> reinstate(@PathVariable UUID organizationId,
            @Valid @RequestBody OrganizationDtos.AdminDecisionRequest request) {
        return ApiResponse.success("Organisation reinstated", service.reinstate(organizationId, request.notes()));
    }
}
