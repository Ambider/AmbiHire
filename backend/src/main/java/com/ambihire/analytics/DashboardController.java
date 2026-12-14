package com.ambihire.analytics;

import com.ambihire.common.ApiResponse;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
@PreAuthorize("hasAnyRole('OWNER','ADMIN','HIRING_MANAGER','SUPER_ADMIN')")
public class DashboardController {
    private final DashboardService service;
    public DashboardController(DashboardService service) { this.service = service; }
    @GetMapping("/stats")
    public ApiResponse<DashboardResponse> stats() { return ApiResponse.success("Dashboard statistics loaded", service.stats()); }
}
