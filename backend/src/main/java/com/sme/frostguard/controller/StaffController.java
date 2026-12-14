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
import com.sme.frostguard.model.Permission;
import com.sme.frostguard.repository.PermissionRepository;
import com.sme.frostguard.service.UserService;

/** Owner manages Staff accounts and their individual permissions. */
@RestController
@RequestMapping("/api/staff")
@PreAuthorize(Access.OWNER)
public class StaffController {
    private final UserService users;
    private final PermissionRepository permissions;
    public StaffController(UserService users, PermissionRepository permissions) { this.users = users; this.permissions = permissions; }

    @GetMapping public List<UserDto> list() { return users.listStaff(); }
    @GetMapping("/permissions") public List<Permission> permissions() { return permissions.findAll(); }
    @PostMapping public ResponseEntity<UserDto> create(@Valid @RequestBody UserCreateRequest r) { return ResponseEntity.status(HttpStatus.CREATED).body(users.ownerCreateStaff(r)); }
    @PutMapping("/{id}") public UserDto update(@PathVariable Long id, @Valid @RequestBody UserUpdateRequest r) { return users.ownerUpdateStaff(id, r); }
    @PutMapping("/{id}/permissions") public UserDto perms(@PathVariable Long id, @Valid @RequestBody PermissionsRequest r) { return users.ownerSetPermissions(id, r.permissions()); }
    @PostMapping("/{id}/approve") public UserDto approve(@PathVariable Long id, @RequestBody PermissionsRequest r) { return users.ownerApproveStaff(id, r.permissions()); }
    @DeleteMapping("/{id}/reject") public Map<String, String> reject(@PathVariable Long id) { users.ownerRejectStaff(id); return Map.of("message", "Sign-up rejected"); }
    @PatchMapping("/{id}/active") public UserDto active(@PathVariable Long id, @RequestParam boolean value) { return users.ownerSetActive(id, value); }
    @PostMapping("/{id}/reset-password") public Map<String, String> reset(@PathVariable Long id, @Valid @RequestBody ResetPasswordRequest r) {
        users.ownerResetPassword(id, r);
        return Map.of("message", "Password reset. The staff member must change it at next login.");
    }
}
