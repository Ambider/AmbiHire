package com.ambihire.mail;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "ambihire.mail.provider", havingValue = "smtp")
public class SmtpEmailProvider implements EmailProvider {
    private final JavaMailSender sender;
    private final String from;
    public SmtpEmailProvider(JavaMailSender sender,
            @org.springframework.beans.factory.annotation.Value("${ambihire.mail.from}") String from) {
        this.sender = sender; this.from = from;
    }
    @Override public void send(String to, String subject, String body) {
        SimpleMailMessage mail = new SimpleMailMessage();
        mail.setFrom(from); mail.setTo(to); mail.setSubject(subject); mail.setText(body);
        sender.send(mail);
    }
}
