package com.ambihire.mail;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class EmailDeliveryService {
    private final ObjectProvider<EmailProvider> providers;
    @Value("${ambihire.mail.provider:disabled}") private String provider;
    @Value("${ambihire.mail.enabled:false}") private boolean enabled;

    public EmailDeliveryService(ObjectProvider<EmailProvider> providers) { this.providers = providers; }

    /** True only when a provider is configured and delivery is enabled. */
    public boolean isEnabled() {
        return enabled && !"disabled".equalsIgnoreCase(provider);
    }

    public void send(String to, String subject, String body) {
        if (!enabled || "disabled".equalsIgnoreCase(provider)) return;
        EmailProvider selected = providers.orderedStream()
                .filter(p -> p.getClass().getSimpleName().toLowerCase().startsWith(provider.toLowerCase()))
                .findFirst().orElseThrow(() -> new IllegalStateException("Email provider '" + provider + "' is not configured"));
        selected.send(to, subject, body);
    }
}
