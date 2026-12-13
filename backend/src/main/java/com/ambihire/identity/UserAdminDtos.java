package com.ambihire.identity;

import java.io.Serializable;
import java.time.Instant;
import java.util.UUID;

public final class UserAdminDtos {
    private UserAdminDtos() {}
    public record UserResponse(UUID id, String name, String email, String phone, String role,
                               UUID organizationId, boolean active, Instant createdAt) implements Serializable {}
    public record UpdateActiveRequest(Boolean active) {}
}
