package com.ambihire.identity;

import com.ambihire.common.ApiResponse;
import com.ambihire.common.PageResponse;
import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class UserAdminController {
    private final UserAdminService service;
    public UserAdminController(UserAdminService service) { this.service = service; }

    @GetMapping
    public ApiResponse<PageResponse<UserAdminDtos.UserResponse>> list(
            @RequestParam(required = false) UUID organizationId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<UserAdminDtos.UserResponse> result = service.list(organizationId, page, size);
        return ApiResponse.success("Users loaded", PageResponse.from(result));
    }

    @PutMapping("/{userId}/active")
    public ApiResponse<UserAdminDtos.UserResponse> setActive(@PathVariable UUID userId,
                                                              @RequestBody UserAdminDtos.UpdateActiveRequest request) {
        if (request == null || request.active() == null) {
            throw new com.ambihire.common.BadRequestException("active must be true or false");
        }
        return ApiResponse.success("User status updated", service.setActive(userId, request.active()));
    }
}
