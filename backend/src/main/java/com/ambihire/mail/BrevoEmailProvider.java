package com.ambihire.mail;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import java.util.Map;

@Component
@ConditionalOnProperty(name = "ambihire.mail.provider", havingValue = "brevo")
public class BrevoEmailProvider implements EmailProvider {
    private final RestClient client;
    private final String apiKey, fromEmail, fromName;
    public BrevoEmailProvider(RestClient.Builder builder,
            @Value("${ambihire.mail.brevo.api-key}") String apiKey,
            @Value("${ambihire.mail.from}") String fromEmail,
            @Value("${ambihire.mail.from-name:AmbiHire}") String fromName) {
        this.client = builder.baseUrl("https://api.brevo.com/v3").build();
        this.apiKey = apiKey; this.fromEmail = fromEmail; this.fromName = fromName;
    }
    @Override public void send(String to, String subject, String body) {
        client.post().uri("/smtp/email").contentType(MediaType.APPLICATION_JSON)
                .header("api-key", apiKey)
                .body(Map.of("sender", Map.of("name", fromName, "email", fromEmail),
                        "to", new Object[]{Map.of("email", to)}, "subject", subject, "textContent", body))
                .retrieve().toBodilessEntity();
    }
}
