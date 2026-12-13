package com.ambihire.identity;

import com.ambihire.common.ApiResponse;
import com.ambihire.security.CurrentUser;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.time.Duration;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;
    private final PasswordResetService passwordResetService;
    private final CurrentUser currentUser;
    @Value("${ambihire.security.jwt.refresh-token-days:7}") private long refreshDays;
    @Value("${ambihire.security.jwt.refresh-cookie-secure:false}") private boolean secureCookie;

    public AuthController(AuthService authService, PasswordResetService passwordResetService, CurrentUser currentUser) {
        this.authService = authService;
        this.passwordResetService = passwordResetService;
        this.currentUser = currentUser;
    }

    @PostMapping("/register")
    public ApiResponse<IdentityDtos.RegisterResponse> register(@Valid @RequestBody IdentityDtos.RegisterRequest request) {
        return ApiResponse.success("User registered successfully", authService.register(request));
    }

    @PostMapping("/password/forgot")
    public ApiResponse<Void> forgotPassword(@Valid @RequestBody PasswordResetDtos.ForgotPasswordRequest request) {
        passwordResetService.requestReset(request.email());
        return ApiResponse.success("If the account exists, a password reset link will be sent", null);
    }

    @PostMapping("/password/reset")
    public ApiResponse<Void> resetPassword(@Valid @RequestBody PasswordResetDtos.ResetPasswordRequest request) {
        passwordResetService.resetPassword(request.token(), request.newPassword());
        return ApiResponse.success("Password reset successfully. Please sign in again.", null);
    }

    @PostMapping("/login")
    public ApiResponse<IdentityDtos.AuthResponse> login(@Valid @RequestBody IdentityDtos.LoginRequest request,
                                                         HttpServletResponse response) {
        AuthService.TokenPair pair = authService.login(request);
        addRefreshCookie(response, pair.refreshToken());
        var body = new IdentityDtos.AuthResponse(pair.accessToken(), pair.accessToken(), "Bearer", pair.expiresIn(), pair.user());
        return ApiResponse.success("Login successful", body);
    }

    @PostMapping("/refresh")
    public ApiResponse<IdentityDtos.AuthResponse> refresh(@CookieValue(name = "ambihire_refresh", required = false) String refreshToken,
                                                           HttpServletResponse response) {
        AuthService.TokenPair pair = authService.refresh(refreshToken);
        addRefreshCookie(response, pair.refreshToken());
        var body = new IdentityDtos.AuthResponse(pair.accessToken(), pair.accessToken(), "Bearer", pair.expiresIn(), pair.user());
        return ApiResponse.success("Access token refreshed", body);
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(@CookieValue(name = "ambihire_refresh", required = false) String refreshToken,
                                     HttpServletResponse response) {
        authService.logout(refreshToken);
        response.addHeader(HttpHeaders.SET_COOKIE, ResponseCookie.from("ambihire_refresh", "")
                .httpOnly(true).secure(secureCookie).sameSite("Strict").path("/api/auth")
                .maxAge(Duration.ZERO).build().toString());
        return ApiResponse.success("Logged out successfully", null);
    }

    @GetMapping("/profile")
    public ApiResponse<IdentityDtos.ProfileResponse> profile() {
        return ApiResponse.success("Profile loaded", authService.profile(currentUser.id()));
    }

    @PutMapping("/profile")
    public ApiResponse<IdentityDtos.ProfileResponse> updateProfile(@Valid @RequestBody IdentityDtos.UpdateProfileRequest request) {
        return ApiResponse.success("Profile updated", authService.updateProfile(currentUser.id(), request));
    }

    private void addRefreshCookie(HttpServletResponse response, String token) {
        ResponseCookie cookie = ResponseCookie.from("ambihire_refresh", token)
                .httpOnly(true).secure(secureCookie).sameSite("Strict")
                .path("/api/auth").maxAge(Duration.ofDays(refreshDays)).build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
