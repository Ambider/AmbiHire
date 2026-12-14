package com.ambihire.screening;

import com.ambihire.common.ApiResponse;
import com.ambihire.common.PageResponse;
import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/screening")
@PreAuthorize("hasAnyRole('OWNER','ADMIN','HIRING_MANAGER','SUPER_ADMIN')")
public class ScreeningController {
    private final ScreeningService service;
    public ScreeningController(ScreeningService service) { this.service = service; }

    @GetMapping
    public ApiResponse<PageResponse<ScreeningService.ScreeningResult>> results(@RequestParam(defaultValue = "0") int page,
                                                                                 @RequestParam(defaultValue = "20") int size) {
        Page<ScreeningService.ScreeningResult> result = service.results(Math.max(0, page), Math.max(1, size));
        return ApiResponse.success("Screening results loaded", PageResponse.from(result));
    }
}
