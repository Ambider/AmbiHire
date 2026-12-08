package com.ambihire.identity;

import com.ambihire.mail.EmailDeliveryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

@Component
@Slf4j
@RequiredArgsConstructor
public class PasswordResetEmailDispatcher {
    @Value("${spring.mail.properties.mail.smtp.from}")
    private String fromEmail;

    private final EmailDeliveryService email;
    private final JavaMailSender mailSender;

    @Value("${ambihire.mail.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    @Async("applicationTaskExecutor")
    public void dispatch(String recipient, String rawToken) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            String base = frontendUrl == null ? "http://localhost:5173" : frontendUrl.replaceAll("/+$", "");
            String link = base + "/reset-password?token=" + java.net.URLEncoder.encode(rawToken, java.nio.charset.StandardCharsets.UTF_8);
            String body = "A password reset was requested for your AmbiHire account.\n\nUse this one-time link within 30 minutes:\n" + link + "\n\nIf you did not request this, ignore this email.";
            message.setFrom(fromEmail);
            message.setTo(recipient);
            message.setSubject("Reset your AmbiHire password");
            message.setText(body);
            mailSender.send(message);
        } catch (Exception ex) {
            log.warn("Password reset email delivery failed: {}", ex.getMessage());
        }
    }
}
