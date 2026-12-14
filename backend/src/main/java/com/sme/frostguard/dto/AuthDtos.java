package com.sme.frostguard.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public final class AuthDtos {
    private AuthDtos() {}

    public record LoginRequest(@NotBlank(message = "Username is required") String username,
                               @NotBlank(message = "Password is required") String password) {}

    public record LoginResponse(String token, long expiresInMs, UserDto user) {}

    public record ChangePasswordRequest(@NotBlank(message = "Current password is required") String currentPassword,
                                        @NotBlank @Size(min = 8, message = "New password must have at least 8 characters") String newPassword) {}

    public record UserDto(Long id, String fullName, String username, String email, String phone, String role,
                          boolean active, boolean mustChangePassword, boolean protectedAccount, boolean setupCompleted,
                          boolean demo, Set<String> permissions, LocalDateTime lastLoginAt, LocalDateTime createdAt, boolean pendingApproval) {}

    public record RegisterRequest(@NotBlank(message = "Full name is required") @Size(max = 100) String fullName,
                                  @NotBlank(message = "Username is required") @Pattern(regexp = "^[A-Za-z0-9._-]{3,60}$", message = "Username: 3-60 letters, numbers, dot, dash or underscore") String username,
                                  @Email(message = "Enter a valid email") String email,
                                  @Pattern(regexp = "^$|^[0-9 +()-]{7,20}$", message = "Enter a valid phone number") String phone,
                                  @NotBlank(message = "Password is required") @Size(min = 8, max = 100, message = "Password must have at least 8 characters") String password,
                                  Boolean removeDemoData) {}

    public record RegistrationStatus(boolean ownerRegistered, boolean demoDataPresent, String businessName) {}

    public record UserCreateRequest(@NotBlank(message = "Full name is required") @Size(max = 100) String fullName,
                                    @NotBlank(message = "Username is required") @Pattern(regexp = "^[A-Za-z0-9._-]{3,60}$", message = "Username: 3-60 letters, numbers, dot, dash or underscore") String username,
                                    @Email(message = "Enter a valid email") String email,
                                    @Pattern(regexp = "^$|^[0-9 +()-]{7,20}$", message = "Enter a valid phone number") String phone,
                                    @NotBlank(message = "Role is required") String role,
                                    @NotBlank @Size(min = 8, message = "Password must have at least 8 characters") String password,
                                    Set<String> permissions) {}

    public record UserUpdateRequest(@NotBlank(message = "Full name is required") @Size(max = 100) String fullName,
                                    @Email(message = "Enter a valid email") String email,
                                    @Pattern(regexp = "^$|^[0-9 +()-]{7,20}$", message = "Enter a valid phone number") String phone,
                                    String role, Set<String> permissions) {}

    public record ProfileUpdateRequest(@NotBlank(message = "Full name is required") @Size(max = 100) String fullName,
                                       @Email(message = "Enter a valid email") String email,
                                       @Pattern(regexp = "^$|^[0-9 +()-]{7,20}$", message = "Enter a valid phone number") String phone) {}

    public record ResetPasswordRequest(@NotBlank @Size(min = 8, message = "Password must have at least 8 characters") String newPassword) {}

    public record PermissionsRequest(@NotNull Set<String> permissions) {}
}
