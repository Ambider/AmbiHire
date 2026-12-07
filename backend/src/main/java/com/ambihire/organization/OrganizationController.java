package com.ambihire.organization;

import com.ambihire.common.ApiResponse;
import com.ambihire.common.PageResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@RestController
@RequestMapping("/api/organizations")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class OrganizationController {
    private final OrganizationService service;
    public OrganizationController(OrganizationService service) { this.service = service; }

    @PostMapping
    public ApiResponse<OrganizationDtos.OrganizationResponse> create(@Valid @RequestBody OrganizationDtos.CreateOrganizationRequest request) {
        return ApiResponse.success("Organization created", service.create(request));
    }

    @GetMapping
    public ApiResponse<PageResponse<OrganizationDtos.OrganizationResponse>> list(@RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<OrganizationDtos.OrganizationResponse> result = service.list(Math.max(0, page), Math.max(1, size));
        return ApiResponse.success("Organizations loaded", PageResponse.from(result));
    }

    @PostMapping("/{organizationId}/staff")
    public ApiResponse<OrganizationService.IdentityStaffResponse> createStaff(@PathVariable UUID organizationId,
            @Valid @RequestBody OrganizationDtos.CreateStaffRequest request) {
        return ApiResponse.success("Organization staff user created", service.createStaff(organizationId, request));
    }
}
