package com.ambihire.identity;

import com.ambihire.common.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.io.Serializable;
import java.util.UUID;

public final class IdentityDtos {
    private IdentityDtos() {}

    public record RegisterRequest(
            @NotBlank @Size(max = 140) String name,
            @NotBlank @Email @Size(max = 190) String email,
            @NotBlank @Size(min = 10, max = 72) String password,
            @Size(max = 30) String phone) {}

    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}
    public record UpdateProfileRequest(@Size(max = 140) String name, @Size(max = 30) String phone,
                                       @Size(max = 500) String profilePicture) {}
    public record RegisterResponse(UUID userId, UUID candidateId, Role role) implements Serializable {}
    public record UserSummary(UUID id, String name, String email, String role, UUID candidateId,
                              UUID organizationId, String orgRole) implements Serializable {}
    public record AuthResponse(String token, String accessToken, String tokenType, long expiresIn,
                               UserSummary user) implements Serializable {}
    public record ProfileResponse(UUID id, String name, String email, String phone, String profilePicture,
                                  String role, UUID organizationId, UUID candidateId,
                                  String orgRole) implements Serializable {}
}
