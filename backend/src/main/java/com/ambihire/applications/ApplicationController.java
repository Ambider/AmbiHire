package com.ambihire.applications;

import com.ambihire.common.ApiResponse;
import com.ambihire.common.PageResponse;
import com.ambihire.screening.ScreeningService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@RestController
@RequestMapping("/api/applications")
public class ApplicationController {
    private final ApplicationService service;
    private final ScreeningService screeningService;
    public ApplicationController(ApplicationService service, ScreeningService screeningService) {
        this.service = service; this.screeningService = screeningService;
    }

    @PostMapping
    @PreAuthorize("hasRole('CANDIDATE')")
    public ApiResponse<ApplicationDtos.ApplicationResponse> create(@Valid @RequestBody ApplicationDtos.CreateApplicationRequest request) {
        return ApiResponse.success("Application submitted", service.create(request));
    }

    @GetMapping
    public ApiResponse<PageResponse<ApplicationDtos.ApplicationResponse>> list(@RequestParam(defaultValue = "0") int page,
                                                                                 @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.success("Applications loaded", service.list(Math.max(0, page), Math.max(1, size)));
    }

    @GetMapping("/{id}")
    public ApiResponse<ApplicationDtos.ApplicationResponse> get(@PathVariable UUID id) {
        return ApiResponse.success("Application loaded", service.get(id));
    }

    @GetMapping("/job/{jobId}")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','HIRING_MANAGER','SUPER_ADMIN')")
    public ApiResponse<PageResponse<ApplicationDtos.ApplicationResponse>> byJob(@PathVariable UUID jobId,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.success("Job applications loaded", service.byJob(jobId, Math.max(0, page), Math.max(1, size)));
    }

    @GetMapping("/candidate/{candidateId}")
    public ApiResponse<PageResponse<ApplicationDtos.ApplicationResponse>> byCandidate(@PathVariable UUID candidateId,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.success("Candidate applications loaded", service.byCandidate(candidateId, Math.max(0, page), Math.max(1, size)));
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','HIRING_MANAGER','SUPER_ADMIN')")
    public ApiResponse<ApplicationDtos.ApplicationResponse> updateStatus(@PathVariable UUID id,
            @Valid @RequestBody ApplicationDtos.StatusUpdateRequest request) {
        return ApiResponse.success("Application status updated", service.updateStatus(id, request));
    }

    @PostMapping("/{id}/screen")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','HIRING_MANAGER','SUPER_ADMIN')")
    public ApiResponse<ApplicationDtos.ApplicationResponse> screen(@PathVariable UUID id) {
        screeningService.requestScreening(id);
        return ApiResponse.success("Resume screening queued", service.get(id));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ApiResponse.success("Application withdrawn", null);
    }
}
