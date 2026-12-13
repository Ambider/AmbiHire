package com.ambihire.audit;

import com.ambihire.common.ApiResponse;
import com.ambihire.common.PageResponse;
import com.ambihire.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/audit")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AuditController {
    private final AuditLogRepository repository;
    private final CurrentUser currentUser;
    public AuditController(AuditLogRepository repository, CurrentUser currentUser) {
        this.repository = repository; this.currentUser = currentUser;
    }

    @GetMapping
    public ApiResponse<PageResponse<AuditLog>> list(@RequestParam(defaultValue = "0") int page,
                                                     @RequestParam(defaultValue = "50") int size) {
        Page<AuditLog> result = repository.findAll(PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100),
                Sort.by(Sort.Direction.DESC, "createdAt")));
        return ApiResponse.success("Audit logs loaded", PageResponse.from(result));
    }
}
