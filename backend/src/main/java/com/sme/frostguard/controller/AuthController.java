package com.sme.frostguard.controller;

import com.sme.frostguard.util.Access;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;

import com.sme.frostguard.dto.AuthDtos.*;
import com.sme.frostguard.service.UserService;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserService users;
    private final com.sme.frostguard.service.RegistrationService registration;
    public AuthController(UserService users, com.sme.frostguard.service.RegistrationService registration) { this.users = users; this.registration = registration; }

    @GetMapping("/registration-status")
    public RegistrationStatus registrationStatus() { return registration.status(); }

    @PostMapping("/register/owner")
    public ResponseEntity<LoginResponse> registerOwner(@Valid @RequestBody RegisterRequest r) { return ResponseEntity.status(HttpStatus.CREATED).body(registration.registerOwner(r)); }

    @PostMapping("/register/staff")
    public ResponseEntity<Map<String, Object>> registerStaff(@Valid @RequestBody RegisterRequest r) {
        UserDto u = registration.registerStaff(r);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message", "Account requested. You can sign in after the Owner approves it.", "username", u.username()));
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest r) { return users.login(r); }

    @GetMapping("/me")
    public UserDto me() { return users.me(); }

    @PutMapping("/profile")
    public UserDto profile(@Valid @RequestBody ProfileUpdateRequest r) { return users.updateProfile(r); }

    @PostMapping("/change-password")
    public Map<String, String> changePassword(@Valid @RequestBody ChangePasswordRequest r) {
        users.changePassword(r);
        return Map.of("message", "Password changed successfully");
    }

    @PreAuthorize(Access.OWNER)
    @PostMapping("/setup-complete")
    public UserDto setupComplete() { return users.completeSetup(); }
}
