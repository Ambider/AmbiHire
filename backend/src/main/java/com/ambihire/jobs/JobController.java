package com.ambihire.jobs;

import com.ambihire.common.ApiResponse;
import com.ambihire.common.PageResponse;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@RestController
@RequestMapping("/api/jobs")
public class JobController {
    private final JobService service;
    public JobController(JobService service) { this.service = service; }

    @PostMapping
    @PreAuthorize("hasRole('RECRUITER')")
    public ApiResponse<JobDtos.JobResponse> create(@Valid @RequestBody JobDtos.CreateJobRequest request) {
        return ApiResponse.success("Job created", service.create(request));
    }

    @GetMapping
    public ApiResponse<PageResponse<JobDtos.JobResponse>> list(@RequestParam(defaultValue = "0") int page,
                                                                 @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.success("Jobs loaded", service.list(Math.max(0, page), Math.max(1, size)));
    }

    @GetMapping("/published")
    public ApiResponse<PageResponse<JobDtos.JobResponse>> published(@RequestParam(defaultValue = "0") int page,
                                                                      @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.success("Published jobs loaded", service.published(Math.max(0, page), Math.max(1, size)));
    }

    @GetMapping("/{id}")
    public ApiResponse<JobDtos.JobResponse> get(@PathVariable UUID id) {
        return ApiResponse.success("Job loaded", service.get(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('RECRUITER','SUPER_ADMIN')")
    public ApiResponse<JobDtos.JobResponse> update(@PathVariable UUID id, @Valid @RequestBody JobDtos.UpdateJobRequest request) {
        return ApiResponse.success("Job updated", service.update(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('RECRUITER','SUPER_ADMIN')")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ApiResponse.success("Job archived", null);
    }
}
