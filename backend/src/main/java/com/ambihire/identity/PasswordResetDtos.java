package com.ambihire.identity;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class PasswordResetDtos {
    private PasswordResetDtos() {}
    public record ForgotPasswordRequest(@NotBlank @Email @Size(max = 190) String email) {}
    public record ResetPasswordRequest(@NotBlank String token,
                                       @NotBlank @Size(min = 10, max = 72) String newPassword) {}
}
