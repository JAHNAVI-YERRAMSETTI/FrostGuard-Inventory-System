package com.sme.frostguard.service;

import com.sme.frostguard.dto.AuthDtos.*;
import com.sme.frostguard.exception.BusinessException;
import com.sme.frostguard.model.Enums.RoleName;
import com.sme.frostguard.model.Enums.Severity;
import com.sme.frostguard.model.User;
import com.sme.frostguard.repository.RoleRepository;
import com.sme.frostguard.repository.UserRepository;
import com.sme.frostguard.security.JwtService;
import com.sme.frostguard.security.UserPrincipal;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashSet;

/**
 * Self-registration.
 * - Owner: the first real (non-demo) Owner registers the business once. Optionally removes the DEMO DATA
 *   and deactivates the demo Owner/Staff logins so the business starts clean.
 * - Staff: anyone can request a Staff account, but it stays inactive (pendingApproval) until the Owner approves it
 *   and chooses its permissions.
 */
@Service
public class RegistrationService {
    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final DemoDataService demo;
    private final NotificationService notifications;
    private final ActivityService activity;
    private final SettingsService settings;
    private final UserService userService;

    public RegistrationService(UserRepository users, RoleRepository roles, PasswordEncoder encoder, JwtService jwt, DemoDataService demo,
                               NotificationService notifications, ActivityService activity, SettingsService settings, UserService userService) {
        this.users = users; this.roles = roles; this.encoder = encoder; this.jwt = jwt; this.demo = demo;
        this.notifications = notifications; this.activity = activity; this.settings = settings; this.userService = userService;
    }

    public boolean ownerRegistered() {
        return users.findByRole_NameOrderByFullName(RoleName.OWNER).stream().anyMatch(u -> !u.isDemo() && u.isActive());
    }

    @Transactional(readOnly = true)
    public RegistrationStatus status() {
        return new RegistrationStatus(ownerRegistered(), demo.hasDemoData(), settings.get("business.name"));
    }

    @Transactional
    public LoginResponse registerOwner(RegisterRequest r) {
        if (ownerRegistered())
            throw new BusinessException("An Owner account is already registered for this business. Ask the Owner or the administrator for access.");
        User u = build(r, RoleName.OWNER);
        u.setActive(true);
        u.setSetupCompleted(false); // show the first-time setup wizard
        u = users.save(u);
        runAs(u);
        activity.log("OWNER_REGISTERED", "Registration", "Owner account '" + u.getUsername() + "' registered");
        if (r.removeDemoData() == null || r.removeDemoData()) {
            if (demo.hasDemoData()) demo.purge();
            for (User d : users.findAll()) {
                if (d.isDemo() && d.getRole().getName() != RoleName.ADMIN && d.isActive()) d.setActive(false);
            }
            activity.log("DEMO_LOGINS_DISABLED", "Registration", "Demo Owner/Staff logins deactivated after real Owner registration");
        }
        u.setLastLoginAt(LocalDateTime.now());
        return new LoginResponse(jwt.generate(new UserPrincipal(u)), jwt.getExpirationMs(), userService.toDto(u));
    }

    @Transactional
    public UserDto registerStaff(RegisterRequest r) {
        if (!ownerRegistered() && !demo.hasDemoData())
            throw new BusinessException("The business Owner has not registered yet. The Owner must register first.");
        User u = build(r, RoleName.STAFF);
        u.setActive(false);
        u.setPendingApproval(true);
        u.setSetupCompleted(true);
        u.setPermissions(new HashSet<>());
        u = users.save(u);
        activity.log(u.getId(), u.getUsername(), "STAFF", "STAFF_REGISTERED", "Registration", "Requested a Staff account (waiting for Owner approval)");
        notifications.raise("STAFF_REQUEST", Severity.WARNING, "New staff sign-up: " + u.getFullName(),
                "@" + u.getUsername() + " registered as Staff. Approve and choose permissions, or reject.", "/app/users", "STAFF_REQ_" + u.getId(), "OWNER");
        return userService.toDto(u);
    }

    private User build(RegisterRequest r, RoleName role) {
        String username = r.username().trim().toLowerCase();
        if (users.existsByUsernameIgnoreCase(username)) throw new BusinessException("Username '" + username + "' is already taken");
        String pwd = r.password();
        if (pwd == null || pwd.length() < 8 || !pwd.matches(".*[A-Za-z].*") || !pwd.matches(".*[0-9].*"))
            throw new BusinessException("Password must have at least 8 characters including a letter and a number");
        User u = new User();
        u.setFullName(r.fullName().trim());
        u.setUsername(username);
        u.setEmail(r.email() == null || r.email().isBlank() ? null : r.email().trim());
        u.setPhone(r.phone() == null || r.phone().isBlank() ? null : r.phone().trim());
        u.setPasswordHash(encoder.encode(pwd));
        u.setRole(roles.findByName(role).orElseThrow());
        u.setMustChangePassword(false); // they chose their own password
        u.setDemo(false);
        return u;
    }

    private void runAs(User u) {
        UserPrincipal p = new UserPrincipal(u);
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(p, null, p.getAuthorities()));
    }
}
