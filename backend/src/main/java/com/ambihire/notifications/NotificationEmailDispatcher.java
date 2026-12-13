package com.ambihire.notifications;

import com.ambihire.identity.UserRepository;
import com.ambihire.mail.EmailDeliveryService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import java.util.UUID;

@Component
public class NotificationEmailDispatcher {
    private static final Logger log = LoggerFactory.getLogger(NotificationEmailDispatcher.class);
    private final UserRepository users;
    private final EmailDeliveryService email;
    public NotificationEmailDispatcher(UserRepository users, EmailDeliveryService email) { this.users = users; this.email = email; }
    @Async("applicationTaskExecutor")
    public void dispatch(UUID userId, String title, String message) {
        try { var user = users.findById(userId).orElse(null); if (user != null) email.send(user.getEmail(), title, message); }
        catch (Exception ex) { log.warn("Email notification delivery failed for user {}: {}", userId, ex.getMessage()); }
    }
}
