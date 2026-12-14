package com.ambihire.interviews;

import com.ambihire.common.ApiResponse;
import com.ambihire.common.PageResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/interviews")
public class InterviewController {
    private final InterviewService service;
    public InterviewController(InterviewService service) { this.service = service; }

    @PostMapping @PreAuthorize("hasAnyRole('OWNER','ADMIN','HIRING_MANAGER')")
    public ApiResponse<InterviewDtos.InterviewResponse> create(@Valid @RequestBody InterviewDtos.CreateInterviewRequest request) {
        return ApiResponse.success("Interview scheduled", service.create(request));
    }
    @GetMapping
    @PreAuthorize("hasAnyRole('CANDIDATE','OWNER','ADMIN','HIRING_MANAGER','SUPER_ADMIN')")
    public ApiResponse<PageResponse<InterviewDtos.InterviewResponse>> list(@RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<InterviewDtos.InterviewResponse> result = service.list(Math.max(0, page), Math.max(1, size));
        return ApiResponse.success("Interviews loaded", PageResponse.from(result));
    }
    @GetMapping("/{id}")
    public ApiResponse<InterviewDtos.InterviewResponse> get(@PathVariable UUID id) {
        return ApiResponse.success("Interview loaded", service.get(id));
    }
    @PutMapping("/{id}") @PreAuthorize("hasAnyRole('OWNER','ADMIN','HIRING_MANAGER','SUPER_ADMIN')")
    public ApiResponse<InterviewDtos.InterviewResponse> update(@PathVariable UUID id,
            @Valid @RequestBody InterviewDtos.UpdateInterviewRequest request) {
        return ApiResponse.success("Interview updated", service.update(id, request));
    }
    @PutMapping("/{id}/cancel") @PreAuthorize("hasAnyRole('OWNER','ADMIN','HIRING_MANAGER','SUPER_ADMIN')")
    public ApiResponse<InterviewDtos.InterviewResponse> cancel(@PathVariable UUID id) {
        return ApiResponse.success("Interview cancelled", service.cancel(id));
    }
    @PostMapping("/{id}/feedback") @PreAuthorize("hasAnyRole('OWNER','ADMIN','HIRING_MANAGER','SUPER_ADMIN')")
    public ApiResponse<InterviewDtos.EvaluationResponse> feedback(@PathVariable UUID id,
            @Valid @RequestBody InterviewDtos.EvaluationRequest request) {
        return ApiResponse.success("Interview feedback submitted", service.submitEvaluation(id, request));
    }
    @GetMapping("/{id}/feedback")
    public ApiResponse<List<InterviewDtos.EvaluationResponse>> feedbacks(@PathVariable UUID id) {
        return ApiResponse.success("Interview feedback loaded", service.evaluations(id));
    }
    @DeleteMapping("/{id}") @PreAuthorize("hasAnyRole('OWNER','ADMIN','HIRING_MANAGER','SUPER_ADMIN')")
    public ApiResponse<Void> delete(@PathVariable UUID id) { service.delete(id); return ApiResponse.success("Interview deleted", null); }
}
