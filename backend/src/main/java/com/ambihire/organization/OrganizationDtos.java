package com.ambihire.organization;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.io.Serializable;
import java.time.Instant;
import java.util.UUID;

public final class OrganizationDtos {
    private OrganizationDtos() {
    }

    public record CreateOrganizationRequest(@NotBlank @Size(max = 160) String name,
                                            @NotBlank @Size(max = 100) String slug,
                                            String plan) {
    }

    public record CreateStaffRequest(@NotBlank String name, @NotBlank @Email String email,
                                     @NotBlank @Size(min = 10, max = 72) String temporaryPassword,
                                     @NotBlank String role) {
    }

    public record OrganizationResponse(UUID id, String name, String slug, String plan,
                                       boolean active, Instant createdAt) implements Serializable {
    }
}
