package com.ambihire.notifications;

import com.ambihire.common.ResourceNotFoundException;
import com.ambihire.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.util.UUID;

@Service
public class NotificationService {
    private final NotificationRepository repository;
    private final CurrentUser currentUser;
    private final NotificationEmailDispatcher emailDispatcher;

    public NotificationService(NotificationRepository repository, CurrentUser currentUser, NotificationEmailDispatcher emailDispatcher) {
        this.repository = repository;
        this.currentUser = currentUser;
        this.emailDispatcher = emailDispatcher;
    }

    @Transactional
    public Notification create(UUID recipientUserId, UUID organizationId, String title, String message,
                               String type, String resourceType, UUID resourceId) {
        Notification notification = new Notification();
        notification.setRecipientUserId(recipientUserId);
        notification.setOrganizationId(organizationId);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setType(type == null ? "GENERAL" : type.toUpperCase());
        notification.setRelatedResourceType(resourceType);
        notification.setRelatedResourceId(resourceId);
        Notification saved = repository.save(notification);
        emailDispatcher.dispatch(recipientUserId, title, message);
        return saved;
    }

    @Transactional
    public NotificationDtos.NotificationResponse createForMe(NotificationDtos.CreateNotificationRequest request) {
        Notification saved = create(currentUser.id(), currentUser.organizationId().orElse(null), request.title(),
                request.message(), request.type(), request.relatedResourceType(), request.relatedResourceId());
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public Page<NotificationDtos.NotificationResponse> mine(Pageable pageable) {
        return repository.findByRecipientUserIdOrderByCreatedAtDesc(currentUser.id(), pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public long unreadCount() { return repository.countByRecipientUserIdAndReadAtIsNull(currentUser.id()); }

    @Transactional
    public NotificationDtos.NotificationResponse markRead(UUID id) {
        Notification n = repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        if (!n.getRecipientUserId().equals(currentUser.id())) throw new ResourceNotFoundException("Notification not found");
        if (n.getReadAt() == null) n.setReadAt(Instant.now());
        return toResponse(repository.save(n));
    }

    @Transactional
    public void markAllRead() {
        Page<Notification> items = repository.findByRecipientUserIdOrderByCreatedAtDesc(currentUser.id(), Pageable.unpaged());
        Instant now = Instant.now();
        items.forEach(n -> { if (n.getReadAt() == null) n.setReadAt(now); });
        repository.saveAll(items.getContent());
    }

    @Transactional
    public void delete(UUID id) {
        Notification n = repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        if (!n.getRecipientUserId().equals(currentUser.id())) throw new ResourceNotFoundException("Notification not found");
        repository.delete(n);
    }

    @Transactional
    public void deleteAllMine() { repository.deleteByRecipientUserId(currentUser.id()); }

    public NotificationDtos.NotificationResponse toResponse(Notification n) {
        return new NotificationDtos.NotificationResponse(n.getId(), n.getTitle(), n.getMessage(), n.getType(),
                n.getRelatedResourceType(), n.getRelatedResourceId(), n.getReadAt(), n.getCreatedAt());
    }
}
