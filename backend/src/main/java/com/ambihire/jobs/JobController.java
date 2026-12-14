package com.ambihire.jobs;

import com.ambihire.common.ApiResponse;
import com.ambihire.common.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

/**
 * Legacy, non-organisation-scoped job endpoints kept for backward compatibility.
 *
 * <p>Writes resolve the organisation from the caller's active organisation. New clients
 * should use {@link OrganizationJobController} at {@code /api/organizations/{organizationId}/jobs}.</p>
 */
@RestController
@RequestMapping("/api/jobs")
@Tag(name = "Jobs (legacy)", description = "Backward-compatible job endpoints; organisation-scoped routes are preferred")
public class JobController {
    private final JobService service;

    public JobController(JobService service) {
        this.service = service;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','HIRING_MANAGER')")
    @Operation(summary = "Create a job in the caller's active organisation; new jobs always start as DRAFT")
    public ApiResponse<JobDtos.JobResponse> create(@Valid @RequestBody JobDtos.CreateJobRequest request) {
        return ApiResponse.success("Job created", service.create(null, request));
    }

    @GetMapping
    @Operation(summary = "List jobs visible to the caller")
    public ApiResponse<PageResponse<JobDtos.JobResponse>> list(@RequestParam(defaultValue = "0") int page,
                                                               @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.success("Jobs loaded", service.list(Math.max(0, page), Math.max(1, size)));
    }

    @GetMapping("/published")
    @Operation(summary = "Public job board (OPEN jobs from verified organisations)")
    public ApiResponse<PageResponse<JobDtos.JobResponse>> published(@RequestParam(defaultValue = "0") int page,
                                                                    @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.success("Published jobs loaded", service.published(Math.max(0, page), Math.max(1, size)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a job if the caller may see it")
    public ApiResponse<JobDtos.JobResponse> get(@PathVariable UUID id) {
        return ApiResponse.success("Job loaded", service.get(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','HIRING_MANAGER')")
    @Operation(summary = "Update a job; the supplied status is ignored")
    public ApiResponse<JobDtos.JobResponse> update(@PathVariable UUID id,
                                                   @Valid @RequestBody JobDtos.UpdateJobRequest request) {
        return ApiResponse.success("Job updated", service.update(null, id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','HIRING_MANAGER')")
    @Operation(summary = "Archive a job")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        service.archive(null, id);
        return ApiResponse.success("Job archived", null);
    }
}
