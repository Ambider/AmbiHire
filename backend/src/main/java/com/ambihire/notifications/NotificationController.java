package com.ambihire.notifications;

import com.ambihire.common.ApiResponse;
import com.ambihire.common.PageResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
    private final NotificationService service;
    public NotificationController(NotificationService service) { this.service = service; }

    @PostMapping
    public ApiResponse<NotificationDtos.NotificationResponse> create(@Valid @RequestBody NotificationDtos.CreateNotificationRequest request) {
        return ApiResponse.success("Notification created", service.createForMe(request));
    }

    @GetMapping
    public ApiResponse<PageResponse<NotificationDtos.NotificationResponse>> mine(@RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<NotificationDtos.NotificationResponse> result = service.mine(org.springframework.data.domain.PageRequest.of(
                Math.max(0, page), Math.min(Math.max(1, size), 100)));
        return ApiResponse.success("Notifications loaded", PageResponse.from(result));
    }
    @GetMapping("/unread")
    public ApiResponse<UnreadCount> unread() { return ApiResponse.success("Unread notification count", new UnreadCount(service.unreadCount())); }
    @PutMapping("/{id}/read")
    public ApiResponse<NotificationDtos.NotificationResponse> markRead(@PathVariable UUID id) {
        return ApiResponse.success("Notification marked as read", service.markRead(id));
    }
    @PutMapping("/read/all")
    public ApiResponse<Void> markAllRead() { service.markAllRead(); return ApiResponse.success("All notifications marked as read", null); }
    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable UUID id) { service.delete(id); return ApiResponse.success("Notification deleted", null); }
    @DeleteMapping("/delete/all")
    public ApiResponse<Void> deleteAll() { service.deleteAllMine(); return ApiResponse.success("All notifications deleted", null); }
    public record UnreadCount(long unreadCount) {}
}
