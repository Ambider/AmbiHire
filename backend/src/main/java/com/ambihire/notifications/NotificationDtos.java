package com.ambihire.notifications;

import jakarta.validation.constraints.NotBlank;
import java.io.Serializable;
import java.time.Instant;
import java.util.UUID;

public final class NotificationDtos {
    private NotificationDtos() {}
    public record CreateNotificationRequest(@NotBlank String title, @NotBlank String message,
                                            String type, String relatedResourceType, UUID relatedResourceId) {}
    public record NotificationResponse(UUID id, String title, String message, String type,
                                       String relatedResourceType, UUID relatedResourceId,
                                       Instant readAt, Instant createdAt) implements Serializable {}
}
