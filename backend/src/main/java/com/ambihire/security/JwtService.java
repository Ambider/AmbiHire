package com.ambihire.security;

import com.ambihire.identity.User;
import com.ambihire.organization.OrganizationRole;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class JwtService {
    private final JwtEncoder encoder;
    @Value("${ambihire.security.jwt.access-token-minutes:15}") private long accessTokenMinutes;

    public JwtService(JwtEncoder encoder) { this.encoder = encoder; }

    /** Token without an active organisation (candidate / platform administrator). */
    public String createAccessToken(User user) { return createAccessToken(user, null, null); }

    /**
     * Token carrying the authenticated user, their platform role and the active organisation context.
     * The organisation id and role are context hints; they are revalidated on every org request.
     */
    public String createAccessToken(User user, UUID activeOrganizationId, OrganizationRole organizationRole) {
        Instant now = Instant.now();
        Set<String> roles = new LinkedHashSet<>();
        roles.add(user.getRole().name());
        if (organizationRole != null) roles.add(organizationRole.name());

        JwtClaimsSet.Builder claims = JwtClaimsSet.builder()
                .issuer("ambihire")
                .id(UUID.randomUUID().toString())
                .issuedAt(now)
                .expiresAt(now.plus(accessTokenMinutes, ChronoUnit.MINUTES))
                .subject(user.getId().toString())
                .claim("email", user.getEmail())
                .claim("name", user.getName())
                .claim("roles", List.copyOf(roles));
        if (activeOrganizationId != null) {
            claims.claim("organizationId", activeOrganizationId.toString());
        }
        if (organizationRole != null) {
            claims.claim("orgRole", organizationRole.name());
        }
        return encoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(), claims.build())).getTokenValue();
    }

    public long accessTokenLifetimeSeconds() { return accessTokenMinutes * 60; }
}
