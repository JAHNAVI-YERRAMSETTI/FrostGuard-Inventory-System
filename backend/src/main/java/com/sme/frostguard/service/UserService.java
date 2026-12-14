package com.sme.frostguard.service;

import com.sme.frostguard.dto.AuthDtos.*;
import com.sme.frostguard.exception.BusinessException;
import com.sme.frostguard.exception.ForbiddenException;
import com.sme.frostguard.exception.NotFoundException;
import com.sme.frostguard.model.Enums.RoleName;
import com.sme.frostguard.model.Permission;
import com.sme.frostguard.model.User;
import com.sme.frostguard.repository.PermissionRepository;
import com.sme.frostguard.repository.RoleRepository;
import com.sme.frostguard.repository.UserRepository;
import com.sme.frostguard.security.JwtService;
import com.sme.frostguard.security.SecurityUtils;
import com.sme.frostguard.security.UserPrincipal;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class UserService {
    private final UserRepository users;
    private final RoleRepository roles;
    private final PermissionRepository permissions;
    private final PasswordEncoder encoder;
    private final AuthenticationManager authManager;
    private final JwtService jwt;
    private final ActivityService activity;
    private final SystemLogService syslog;
    private final SettingsService settings;

    public UserService(UserRepository users, RoleRepository roles, PermissionRepository permissions, PasswordEncoder encoder,
                       AuthenticationManager authManager, JwtService jwt, ActivityService activity, SystemLogService syslog,
                       SettingsService settings) {
        this.users = users; this.roles = roles; this.permissions = permissions; this.encoder = encoder;
        this.authManager = authManager; this.jwt = jwt; this.activity = activity; this.syslog = syslog; this.settings = settings;
    }

    // ---------------- authentication ----------------

    @Transactional
    public LoginResponse login(LoginRequest req) {
        Authentication auth;
        try {
            auth = authManager.authenticate(new UsernamePasswordAuthenticationToken(req.username().trim(), req.password()));
        } catch (DisabledException e) {
            users.findByUsernameIgnoreCase(req.username().trim()).filter(User::isPendingApproval).ifPresent(x -> {
                throw new BusinessException("Your account is waiting for the Owner's approval. You can sign in once the Owner approves it.");
            });
            syslog.warn("Auth", "Login attempt on deactivated account '" + req.username() + "'", null);
            throw e;
        } catch (Exception e) {
            syslog.warn("Auth", "Failed login for username '" + req.username() + "'", null);
            throw new BadCredentialsException("bad");
        }
        UserPrincipal p = (UserPrincipal) auth.getPrincipal();
        if (!p.isAdmin() && settings.getBool("system.maintenanceMode")) {
            throw new BusinessException(settings.get("system.maintenanceMessage"));
        }
        User u = users.findById(p.getId()).orElseThrow();
        u.setLastLoginAt(LocalDateTime.now());
        activity.log(u.getId(), u.getUsername(), p.getRole().name(), "LOGIN", "Auth", "Signed in");
        return new LoginResponse(jwt.generate(p), jwt.getExpirationMs(), toDto(u));
    }

    @Transactional(readOnly = true)
    public UserDto me() { return toDto(currentUser()); }

    @Transactional
    public UserDto updateProfile(ProfileUpdateRequest r) {
        User u = currentUser();
        u.setFullName(r.fullName().trim());
        u.setEmail(blank(r.email()));
        u.setPhone(blank(r.phone()));
        activity.log("PROFILE_UPDATED", "Profile", "Updated own profile");
        return toDto(u);
    }

    @Transactional
    public void changePassword(ChangePasswordRequest r) {
        User u = currentUser();
        if (!encoder.matches(r.currentPassword(), u.getPasswordHash())) throw new BusinessException("Current password is incorrect");
        if (r.currentPassword().equals(r.newPassword())) throw new BusinessException("New password must be different from the current password");
        checkStrength(r.newPassword());
        u.setPasswordHash(encoder.encode(r.newPassword()));
        u.setMustChangePassword(false);
        activity.log("PASSWORD_CHANGED", "Profile", "Changed own password");
    }

    @Transactional
    public UserDto completeSetup() {
        User u = currentUser();
        u.setSetupCompleted(true);
        activity.log("SETUP_COMPLETED", "Setup", "Completed / dismissed the first-time setup wizard");
        return toDto(u);
    }

    // ---------------- admin: all accounts ----------------

    @Transactional(readOnly = true)
    public List<UserDto> listAll() {
        return users.findAll().stream().sorted(Comparator.comparing((User u) -> u.getRole().getName()).thenComparing(User::getFullName)).map(this::toDto).toList();
    }

    @Transactional
    public UserDto adminCreate(UserCreateRequest r) {
        RoleName role = parseRole(r.role());
        User u = newUser(r, role);
        activity.log("USER_CREATED", "User Management", "Admin created " + role + " account '" + u.getUsername() + "'");
        return toDto(u);
    }

    @Transactional
    public UserDto adminUpdate(Long id, UserUpdateRequest r) {
        User u = find(id);
        UserPrincipal me = SecurityUtils.current();
        if (u.isProtectedAccount() && !u.getId().equals(me.getId())) throw new ForbiddenException("Protected technical accounts can only be edited by themselves");
        u.setFullName(r.fullName().trim());
        u.setEmail(blank(r.email()));
        u.setPhone(blank(r.phone()));
        if (r.role() != null && !r.role().isBlank()) {
            RoleName newRole = parseRole(r.role());
            if (u.getId().equals(me.getId()) && newRole != u.getRole().getName()) throw new BusinessException("You cannot change your own role");
            if (u.getRole().getName() == RoleName.OWNER && newRole != RoleName.OWNER) ensureAnotherActiveOwner(u);
            u.setRole(roles.findByName(newRole).orElseThrow());
        }
        if (u.getRole().getName() == RoleName.STAFF && r.permissions() != null) u.setPermissions(resolvePermissions(r.permissions()));
        if (u.getRole().getName() != RoleName.STAFF) u.getPermissions().clear();
        activity.log("USER_UPDATED", "User Management", "Admin updated account '" + u.getUsername() + "' (role " + u.getRole().getName() + ")");
        return toDto(u);
    }

    @Transactional
    public UserDto adminSetActive(Long id, boolean active) {
        User u = find(id);
        if (u.getId().equals(SecurityUtils.currentUserId())) throw new BusinessException("You cannot deactivate your own account");
        if (u.isProtectedAccount() && !active) throw new ForbiddenException("The protected Admin account cannot be deactivated");
        if (!active && u.getRole().getName() == RoleName.OWNER) ensureAnotherActiveOwner(u);
        u.setActive(active);
        activity.log(active ? "USER_ACTIVATED" : "USER_DEACTIVATED", "User Management", "Admin " + (active ? "activated" : "deactivated") + " '" + u.getUsername() + "'");
        return toDto(u);
    }

    @Transactional
    public void adminResetPassword(Long id, ResetPasswordRequest r) {
        User u = find(id);
        if (u.isProtectedAccount() && !u.getId().equals(SecurityUtils.currentUserId())) throw new ForbiddenException("Protected accounts can only reset their own password");
        checkStrength(r.newPassword());
        u.setPasswordHash(encoder.encode(r.newPassword()));
        u.setMustChangePassword(true);
        activity.log("PASSWORD_RESET", "User Management", "Admin reset password for '" + u.getUsername() + "' (must change at next login)");
    }

    // ---------------- owner: staff accounts ----------------

    @Transactional(readOnly = true)
    public List<UserDto> listStaff() {
        return users.findByRole_NameOrderByFullName(RoleName.STAFF).stream().map(this::toDto).toList();
    }

    @Transactional
    public UserDto ownerCreateStaff(UserCreateRequest r) {
        User u = newUser(r, RoleName.STAFF);
        activity.log("STAFF_CREATED", "User Management", "Owner created staff account '" + u.getUsername() + "' with permissions " + codes(u));
        return toDto(u);
    }

    @Transactional
    public UserDto ownerUpdateStaff(Long id, UserUpdateRequest r) {
        User u = staff(id);
        u.setFullName(r.fullName().trim());
        u.setEmail(blank(r.email()));
        u.setPhone(blank(r.phone()));
        if (r.permissions() != null) u.setPermissions(resolvePermissions(r.permissions()));
        activity.log("STAFF_UPDATED", "User Management", "Owner updated staff '" + u.getUsername() + "' permissions " + codes(u));
        return toDto(u);
    }

    @Transactional
    public UserDto ownerSetPermissions(Long id, Set<String> perms) {
        User u = staff(id);
        u.setPermissions(resolvePermissions(perms));
        activity.log("STAFF_PERMISSIONS", "User Management", "Owner set permissions of '" + u.getUsername() + "' to " + codes(u));
        return toDto(u);
    }

    @Transactional
    public UserDto ownerSetActive(Long id, boolean active) {
        User u = staff(id);
        u.setActive(active);
        activity.log(active ? "STAFF_ACTIVATED" : "STAFF_DEACTIVATED", "User Management", (active ? "Activated" : "Deactivated") + " staff '" + u.getUsername() + "'");
        return toDto(u);
    }

    @Transactional
    public UserDto ownerApproveStaff(Long id, Set<String> perms) {
        User u = staff(id);
        if (!u.isPendingApproval()) throw new BusinessException("This account is not waiting for approval");
        u.setPermissions(resolvePermissions(perms == null ? Set.of() : perms));
        u.setPendingApproval(false);
        u.setActive(true);
        activity.log("STAFF_APPROVED", "User Management", "Approved staff sign-up '" + u.getUsername() + "' with permissions " + codes(u));
        return toDto(u);
    }

    @Transactional
    public void ownerRejectStaff(Long id) {
        User u = staff(id);
        if (!u.isPendingApproval()) throw new BusinessException("Only pending sign-ups can be rejected. Deactivate active accounts instead.");
        activity.log("STAFF_REJECTED", "User Management", "Rejected staff sign-up '" + u.getUsername() + "'");
        users.delete(u);
    }

    @Transactional
    public void ownerResetPassword(Long id, ResetPasswordRequest r) {
        User u = staff(id);
        checkStrength(r.newPassword());
        u.setPasswordHash(encoder.encode(r.newPassword()));
        u.setMustChangePassword(true);
        activity.log("STAFF_PASSWORD_RESET", "User Management", "Owner reset password for staff '" + u.getUsername() + "'");
    }

    // ---------------- helpers ----------------

    public User currentUser() {
        Long id = SecurityUtils.currentUserId();
        if (id == null) throw new ForbiddenException("Not signed in");
        return find(id);
    }

    public User currentUserOrNull() {
        Long id = SecurityUtils.currentUserId();
        return id == null ? null : users.findById(id).orElse(null);
    }

    private User newUser(UserCreateRequest r, RoleName role) {
        if (users.existsByUsernameIgnoreCase(r.username().trim())) throw new BusinessException("Username '" + r.username() + "' is already taken");
        checkStrength(r.password());
        User u = new User();
        u.setFullName(r.fullName().trim());
        u.setUsername(r.username().trim().toLowerCase());
        u.setEmail(blank(r.email()));
        u.setPhone(blank(r.phone()));
        u.setPasswordHash(encoder.encode(r.password()));
        u.setRole(roles.findByName(role).orElseThrow());
        u.setMustChangePassword(true);
        u.setActive(true);
        u.setSetupCompleted(role != RoleName.OWNER);
        if (role == RoleName.STAFF) u.setPermissions(resolvePermissions(r.permissions() == null ? Set.of() : r.permissions()));
        u.setCreatedBy(currentUserOrNull());
        return users.save(u);
    }

    private Set<Permission> resolvePermissions(Set<String> codes) {
        Set<Permission> set = new HashSet<>(permissions.findByCodeIn(codes));
        if (set.size() != codes.size()) {
            Set<String> found = set.stream().map(Permission::getCode).collect(Collectors.toSet());
            List<String> unknown = codes.stream().filter(c -> !found.contains(c)).toList();
            throw new BusinessException("Unknown permission(s): " + unknown);
        }
        return set;
    }

    private void ensureAnotherActiveOwner(User u) {
        long otherOwners = users.findByRole_NameOrderByFullName(RoleName.OWNER).stream().filter(o -> o.isActive() && !o.getId().equals(u.getId())).count();
        if (otherOwners == 0) throw new BusinessException("At least one active Owner account must remain");
    }

    private User staff(Long id) {
        User u = find(id);
        if (u.getRole().getName() != RoleName.STAFF) throw new ForbiddenException("Owners can only manage Staff accounts");
        return u;
    }

    private User find(Long id) { return users.findById(id).orElseThrow(() -> NotFoundException.of("User", id)); }

    private RoleName parseRole(String r) {
        try { return RoleName.valueOf(r.trim().toUpperCase()); }
        catch (Exception e) { throw new BusinessException("Role must be ADMIN, OWNER or STAFF"); }
    }

    private void checkStrength(String pwd) {
        if (pwd == null || pwd.length() < 8 || !pwd.matches(".*[A-Za-z].*") || !pwd.matches(".*[0-9].*"))
            throw new BusinessException("Password must have at least 8 characters including a letter and a number");
    }

    private static String codes(User u) { return u.getPermissions().stream().map(Permission::getCode).sorted().toList().toString(); }
    private static String blank(String s) { return s == null || s.isBlank() ? null : s.trim(); }

    public UserDto toDto(User u) {
        UserPrincipal p = new UserPrincipal(u);
        return new UserDto(u.getId(), u.getFullName(), u.getUsername(), u.getEmail(), u.getPhone(), u.getRole().getName().name(),
                u.isActive(), u.isMustChangePassword(), u.isProtectedAccount(), u.isSetupCompleted(), u.isDemo(),
                p.getPermissions(), u.getLastLoginAt(), u.getCreatedAt(), u.isPendingApproval());
    }
}
