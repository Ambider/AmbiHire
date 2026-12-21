
package com.ambihire.common;

import com.ambihire.identity.User;
import com.ambihire.identity.UserRepository;
import com.ambihire.organization.Organization;
import com.ambihire.organization.OrganizationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Component
public class BootstrapAdminRunner implements ApplicationRunner {

    private static final Logger log =
            LoggerFactory.getLogger(BootstrapAdminRunner.class);

    private final UserRepository users;
    private final OrganizationRepository organizations;
    private final PasswordEncoder passwordEncoder;

    @Value("${ambihire.bootstrap-admin.enabled:false}")
    private boolean enabled;

    @Value("${ambihire.bootstrap-admin.name:}")
    private String name;

    @Value("${ambihire.bootstrap-admin.email:}")
    private String email;

    @Value("${ambihire.bootstrap-admin.password:}")
    private String password;

    public BootstrapAdminRunner(
            UserRepository users,
            OrganizationRepository organizations,
            PasswordEncoder passwordEncoder
    ) {
        this.users = users;
        this.organizations = organizations;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {

        log.info("Starting AmbiHire bootstrap admin process.");

        if (!enabled) {
            log.warn("Bootstrap admin is disabled.");
            return;
        }

        if (name == null || name.isBlank()) {
            throw new IllegalStateException("Bootstrap admin name is missing.");
        }

        if (email == null || email.isBlank()) {
            throw new IllegalStateException("Bootstrap admin email is missing.");
        }

        if (password == null || password.length() < 8) {
            throw new IllegalStateException(
                    "Bootstrap admin password must contain at least 12 characters."
            );
        }

        String normalizedEmail =
                email.trim().toLowerCase(Locale.ROOT);

        if (users.existsByEmailIgnoreCase(normalizedEmail)) {
            log.info("Admin already exists: {}", normalizedEmail);
            return;
        }

        Organization platform = organizations
                .findBySlug("ambihire-platform")
                .orElseGet(() -> organizations.saveAndFlush(
                        Organization.platformOrganization()
                ));

        User admin = new User();
        admin.setName(name.trim());
        admin.setEmail(normalizedEmail);
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.setRole(Role.SUPER_ADMIN);
        admin.setOrganizationId(platform.getId());
        admin.setActive(true);

        User savedAdmin = users.saveAndFlush(admin);

        log.info(
                "Bootstrap admin created successfully. ID: {}, Email: {}",
                savedAdmin.getId(),
                savedAdmin.getEmail()
        );
    }
}
