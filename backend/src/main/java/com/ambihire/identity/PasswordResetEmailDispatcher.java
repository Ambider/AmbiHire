package com.ambihire.identity;

import com.ambihire.mail.EmailDeliveryService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

@Component
public class PasswordResetEmailDispatcher {
    private static final Logger log = LoggerFactory.getLogger(PasswordResetEmailDispatcher.class);
    private final EmailDeliveryService email;
    @Value("${ambihire.mail.frontend-url:http://localhost:5173}") private String frontendUrl;
    public PasswordResetEmailDispatcher(EmailDeliveryService email) { this.email = email; }
    @Async("applicationTaskExecutor")
    public void dispatch(String recipient, String rawToken) {
        try {
            String base = frontendUrl == null ? "http://localhost:5173" : frontendUrl.replaceAll("/+$", "");
            String link = base + "/reset-password?token=" + java.net.URLEncoder.encode(rawToken, java.nio.charset.StandardCharsets.UTF_8);
            String body = "A password reset was requested for your AmbiHire account.\n\nUse this one-time link within 30 minutes:\n" + link + "\n\nIf you did not request this, ignore this email.";
            email.send(recipient, "Reset your AmbiHire password", body);
        } catch (Exception ex) { log.warn("Password reset email delivery failed: {}", ex.getMessage()); }
    }
}
