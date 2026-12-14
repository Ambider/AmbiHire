package com.ambihire.candidates;

import com.ambihire.common.ApiResponse;
import com.ambihire.common.PageResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@RestController
@RequestMapping("/api/candidates")
public class CandidateController {
    private final CandidateService service;
    public CandidateController(CandidateService service) { this.service = service; }

    @GetMapping("/me")
    @PreAuthorize("hasRole('CANDIDATE')")
    public ApiResponse<CandidateDtos.CandidateResponse> mine() {
        return ApiResponse.success("Candidate profile loaded", service.mine());
    }

    @PutMapping("/me")
    @PreAuthorize("hasRole('CANDIDATE')")
    public ApiResponse<CandidateDtos.CandidateResponse> updateMine(@Valid @RequestBody CandidateDtos.UpdateCandidateRequest request) {
        return ApiResponse.success("Candidate profile updated", service.updateMine(request));
    }

    @PutMapping("/me/privacy")
    @PreAuthorize("hasRole('CANDIDATE')")
    public ApiResponse<CandidateDtos.CandidateResponse> updatePrivacy(@Valid @RequestBody CandidateDtos.PrivacyRequest request) {
        return ApiResponse.success("Candidate discovery consent updated", service.updatePrivacy(request));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','HIRING_MANAGER','SUPER_ADMIN')")
    public ApiResponse<PageResponse<CandidateDtos.CandidateResponse>> search(@RequestParam(required = false) String name,
                                                                               @RequestParam(required = false) String skills,
                                                                               @RequestParam(required = false) String status,
                                                                               @RequestParam(defaultValue = "0") int page,
                                                                               @RequestParam(defaultValue = "20") int size) {
        Page<CandidateDtos.CandidateResponse> result = service.search(name, skills, status, Math.max(0, page), Math.max(1, size));
        return ApiResponse.success("Candidates loaded", PageResponse.from(result));
    }

    @GetMapping("/{id}")
    public ApiResponse<CandidateDtos.CandidateResponse> get(@PathVariable UUID id) {
        return ApiResponse.success("Candidate loaded", service.get(id));
    }
}
