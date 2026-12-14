package com.ambihire.jobs;

import com.ambihire.common.ApiResponse;
import com.ambihire.common.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * Organisation-scoped job management. Every request is revalidated against the
 * caller's real membership by {@code OrganizationAccessService}; the path id is
 * never trusted on its own.
 */
@RestController
@RequestMapping("/api/organizations/{organizationId}/jobs")
@PreAuthorize("isAuthenticated()")
@Tag(name = "Organisation jobs", description = "Organisation-scoped job lifecycle and hiring-manager assignments")
public class OrganizationJobController {
    private final JobService service;

    public OrganizationJobController(JobService service) {
        this.service = service;
    }

    @PostMapping
    @Operation(summary = "Create a job (OWNER/ADMIN/HIRING_MANAGER); always starts as DRAFT")
    public ApiResponse<JobDtos.JobResponse> create(@PathVariable UUID organizationId,
                                                   @Valid @RequestBody JobDtos.CreateJobRequest request) {
        return ApiResponse.success("Job created", service.create(organizationId, request));
    }

    @GetMapping
    @Operation(summary = "List jobs in the organisation")
    public ApiResponse<PageResponse<JobDtos.JobResponse>> list(@PathVariable UUID organizationId,
                                                               @RequestParam(defaultValue = "0") int page,
                                                               @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.success("Jobs loaded",
                service.listByOrganization(organizationId, Math.max(0, page), Math.max(1, size)));
    }

    @GetMapping("/{jobId}")
    @Operation(summary = "Get a job in the organisation")
    public ApiResponse<JobDtos.JobResponse> get(@PathVariable UUID organizationId, @PathVariable UUID jobId) {
        service.listByOrganization(organizationId, 0, 1);
        return ApiResponse.success("Job loaded", service.getScoped(organizationId, jobId));
    }

    @PutMapping("/{jobId}")
    @Operation(summary = "Update a job; the supplied status is ignored")
    public ApiResponse<JobDtos.JobResponse> update(@PathVariable UUID organizationId, @PathVariable UUID jobId,
                                                   @Valid @RequestBody JobDtos.UpdateJobRequest request) {
        return ApiResponse.success("Job updated", service.update(organizationId, jobId, request));
    }

    @DeleteMapping("/{jobId}")
    @Operation(summary = "Archive a job")
    public ApiResponse<Void> archive(@PathVariable UUID organizationId, @PathVariable UUID jobId) {
        service.archive(organizationId, jobId);
        return ApiResponse.success("Job archived", null);
    }

    @PostMapping("/{jobId}/publish")
    @Operation(summary = "Publish a DRAFT/PAUSED/CLOSED job (organisation must be verified)")
    public ApiResponse<JobDtos.JobResponse> publish(@PathVariable UUID organizationId, @PathVariable UUID jobId) {
        return ApiResponse.success("Job published", service.publish(organizationId, jobId));
    }

    @PostMapping("/{jobId}/pause")
    @Operation(summary = "Pause an open job")
    public ApiResponse<JobDtos.JobResponse> pause(@PathVariable UUID organizationId, @PathVariable UUID jobId) {
        return ApiResponse.success("Job paused", service.pause(organizationId, jobId));
    }

    @PostMapping("/{jobId}/close")
    @Operation(summary = "Close a job")
    public ApiResponse<JobDtos.JobResponse> close(@PathVariable UUID organizationId, @PathVariable UUID jobId) {
        return ApiResponse.success("Job closed", service.close(organizationId, jobId));
    }

    @GetMapping("/{jobId}/assignments")
    @Operation(summary = "List hiring managers assigned to the job")
    public ApiResponse<List<JobDtos.JobAssignmentResponse>> assignments(@PathVariable UUID organizationId,
                                                                        @PathVariable UUID jobId) {
        return ApiResponse.success("Assignments loaded", service.assignments(organizationId, jobId));
    }

    @PostMapping("/{jobId}/assignments")
    @Operation(summary = "Assign an active organisation member to the job")
    public ApiResponse<JobDtos.JobAssignmentResponse> assign(@PathVariable UUID organizationId,
                                                             @PathVariable UUID jobId,
                                                             @Valid @RequestBody JobDtos.AssignJobRequest request) {
        return ApiResponse.success("Member assigned", service.assign(organizationId, jobId, request.userId()));
    }

    @DeleteMapping("/{jobId}/assignments/{userId}")
    @Operation(summary = "Remove a hiring manager assignment")
    public ApiResponse<Void> unassign(@PathVariable UUID organizationId, @PathVariable UUID jobId,
                                      @PathVariable UUID userId) {
        service.unassign(organizationId, jobId, userId);
        return ApiResponse.success("Assignment removed", null);
    }
}
