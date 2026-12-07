package com.ambihire.common;

import com.ambihire.identity.User;
import com.ambihire.identity.UserRepository;
import com.ambihire.organization.Organization;
import com.ambihire.organization.OrganizationRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class BootstrapAdminRunner implements ApplicationRunner {
    private final UserRepository users;
    private final OrganizationRepository organizations;
    private final PasswordEncoder passwordEncoder;
    @Value("${ambihire.bootstrap-admin.enabled:false}") private boolean enabled;
    @Value("${ambihire.bootstrap-admin.name:Platform Admin}") private String name;
    @Value("${ambihire.bootstrap-admin.email:admin@ambihire.local}") private String email;
    @Value("${ambihire.bootstrap-admin.password:}") private String password;

    public BootstrapAdminRunner(UserRepository users, OrganizationRepository organizations, PasswordEncoder passwordEncoder) {
        this.users = users;
        this.organizations = organizations;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!enabled || password == null || password.length() < 12 || users.existsByEmailIgnoreCase(email)) return;
        Organization platform = organizations.findBySlug("ambihire-platform")
                .orElseGet(() -> organizations.save(Organization.platformOrganization()));
        User admin = new User();
        admin.setName(name);
        admin.setEmail(email.toLowerCase());
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.setRole(Role.SUPER_ADMIN);
        admin.setOrganizationId(platform.getId());
        admin.setActive(true);
        users.save(admin);
    }
}
