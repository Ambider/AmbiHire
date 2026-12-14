package com.ambihire.discovery;

import com.ambihire.common.ApiResponse;
import com.ambihire.common.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

/**
 * Organisation-scoped candidate discovery. The path organisation and job ids are
 * revalidated against real membership; recommended candidates come from matching
 * results and are never converted into applications automatically.
 */
@RestController
@RequestMapping("/api/organizations/{organizationId}/jobs/{jobId}/candidates")
@PreAuthorize("isAuthenticated()")
@Tag(name = "Candidate discovery", description = "Applicants, recommended candidates, shortlisting, contact consent")
public class CandidateDiscoveryController {
    private final CandidateDiscoveryService service;

    public CandidateDiscoveryController(CandidateDiscoveryService service) {
        this.service = service;
    }

    @GetMapping("/applicants")
    @Operation(summary = "List candidates who applied to this job")
    public ApiResponse<PageResponse<CandidateDiscoveryDtos.DiscoveryCandidateResponse>> applicants(
            @PathVariable UUID organizationId, @PathVariable UUID jobId,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.success("Applicants loaded",
                service.applicants(organizationId, jobId, page, size));
    }

    @GetMapping("/recommended")
    @Operation(summary = "List recommended candidates from matching results")
    public ApiResponse<PageResponse<CandidateDiscoveryDtos.DiscoveryCandidateResponse>> recommended(
            @PathVariable UUID organizationId, @PathVariable UUID jobId,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.success("Recommended candidates loaded",
                service.recommended(organizationId, jobId, page, size));
    }

    @PostMapping("/recommended/refresh")
    @Operation(summary = "Synchronously recalculate matches for this job (broker-independent)")
    public ApiResponse<CandidateDiscoveryDtos.RefreshResponse> refresh(@PathVariable UUID organizationId,
                                                                       @PathVariable UUID jobId) {
        return ApiResponse.success("Matching recalculated", service.refresh(organizationId, jobId));
    }

    @GetMapping("/saved")
    @Operation(summary = "List saved/shortlisted/rejected/contacted candidates for this job")
    public ApiResponse<PageResponse<CandidateDiscoveryDtos.DiscoveryCandidateResponse>> saved(
            @PathVariable UUID organizationId, @PathVariable UUID jobId,
            @RequestParam(required = false) DiscoveryStage stage,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.success("Saved candidates loaded",
                service.savedCandidates(organizationId, jobId, stage, page, size));
    }

    @GetMapping("/{candidateId}")
    @Operation(summary = "Get a discoverable candidate with consent-aware contact masking")
    public ApiResponse<CandidateDiscoveryDtos.DiscoveryCandidateResponse> get(@PathVariable UUID organizationId,
                                                                              @PathVariable UUID jobId,
                                                                              @PathVariable UUID candidateId) {
        return ApiResponse.success("Candidate loaded", service.get(organizationId, jobId, candidateId));
    }

    @PostMapping("/{candidateId}/shortlist")
    @Operation(summary = "Shortlist a candidate (updates the application when one exists)")
    public ApiResponse<CandidateDiscoveryDtos.DiscoveryCandidateResponse> shortlist(
            @PathVariable UUID organizationId, @PathVariable UUID jobId, @PathVariable UUID candidateId,
            @Valid @RequestBody(required = false) CandidateDiscoveryDtos.MarkCandidateRequest request) {
        return ApiResponse.success("Candidate shortlisted",
                service.mark(organizationId, jobId, candidateId, DiscoveryStage.SHORTLISTED, request));
    }

    @PostMapping("/{candidateId}/reject")
    @Operation(summary = "Reject a candidate (updates the application when one exists)")
    public ApiResponse<CandidateDiscoveryDtos.DiscoveryCandidateResponse> reject(
            @PathVariable UUID organizationId, @PathVariable UUID jobId, @PathVariable UUID candidateId,
            @Valid @RequestBody(required = false) CandidateDiscoveryDtos.MarkCandidateRequest request) {
        return ApiResponse.success("Candidate rejected",
                service.mark(organizationId, jobId, candidateId, DiscoveryStage.REJECTED, request));
    }

    @PostMapping("/{candidateId}/saved")
    @Operation(summary = "Save a candidate for later review")
    public ApiResponse<CandidateDiscoveryDtos.DiscoveryCandidateResponse> save(
            @PathVariable UUID organizationId, @PathVariable UUID jobId, @PathVariable UUID candidateId,
            @Valid @RequestBody(required = false) CandidateDiscoveryDtos.MarkCandidateRequest request) {
        return ApiResponse.success("Candidate saved",
                service.mark(organizationId, jobId, candidateId, DiscoveryStage.SAVED, request));
    }

    @DeleteMapping("/{candidateId}/saved")
    @Operation(summary = "Remove a saved-candidate interaction")
    public ApiResponse<CandidateDiscoveryDtos.DiscoveryCandidateResponse> removeSaved(
            @PathVariable UUID organizationId, @PathVariable UUID jobId, @PathVariable UUID candidateId) {
        return ApiResponse.success("Saved candidate removed",
                service.removeSaved(organizationId, jobId, candidateId));
    }

    @PostMapping("/{candidateId}/contact")
    @Operation(summary = "Reveal contact details when the candidate consented or applied; audited")
    public ApiResponse<CandidateDiscoveryDtos.ContactRevealResponse> contact(@PathVariable UUID organizationId,
                                                                             @PathVariable UUID jobId,
                                                                             @PathVariable UUID candidateId) {
        return ApiResponse.success("Contact details released",
                service.contact(organizationId, jobId, candidateId));
    }
}
