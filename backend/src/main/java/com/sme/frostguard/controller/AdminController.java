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
import com.sme.frostguard.model.*;
import com.sme.frostguard.repository.*;
import com.sme.frostguard.service.*;
import com.sme.frostguard.util.Perms;

/** Technical administration (ADMIN role only – also enforced by the security filter chain for /api/admin/**). */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize(Access.ADMIN)
public class AdminController {
    private final UserService users;
    private final RoleRepository roles;
    private final PermissionRepository permissions;
    private final SettingsService settings;
    private final HealthService health;
    private final SystemLogRepository logs;
    private final ActivityService activity;
    private final NotificationService notifications;
    private final OperationsService ops;
    private final DemoDataService demo;

    public AdminController(UserService users, RoleRepository roles, PermissionRepository permissions, SettingsService settings, HealthService health,
                           SystemLogRepository logs, ActivityService activity, NotificationService notifications, OperationsService ops, DemoDataService demo) {
        this.users = users; this.roles = roles; this.permissions = permissions; this.settings = settings; this.health = health;
        this.logs = logs; this.activity = activity; this.notifications = notifications; this.ops = ops; this.demo = demo;
    }

    @GetMapping("/dashboard") public Map<String, Object> dashboard() { return health.adminDashboard(); }
    @GetMapping("/health") public Map<String, Object> health() { return health.health(); }

    @GetMapping("/users") public List<UserDto> users() { return users.listAll(); }
    @PostMapping("/users") public ResponseEntity<UserDto> create(@Valid @RequestBody UserCreateRequest r) { return ResponseEntity.status(HttpStatus.CREATED).body(users.adminCreate(r)); }
    @PutMapping("/users/{id}") public UserDto update(@PathVariable Long id, @Valid @RequestBody UserUpdateRequest r) { return users.adminUpdate(id, r); }
    @PatchMapping("/users/{id}/active") public UserDto active(@PathVariable Long id, @RequestParam boolean value) { return users.adminSetActive(id, value); }
    @PostMapping("/users/{id}/reset-password") public Map<String, String> reset(@PathVariable Long id, @Valid @RequestBody ResetPasswordRequest r) {
        users.adminResetPassword(id, r);
        return Map.of("message", "Password reset. The user must change it at next login.");
    }

    @GetMapping("/roles")
    public Map<String, Object> roles() {
        return Map.of("roles", roles.findAll(), "permissions", permissions.findAll(),
                "matrix", Map.of(
                        "ADMIN", List.of("User & role management", "System configuration", "Application health", "System logs", "Technical support", "Read-only business access (logged)"),
                        "OWNER", List.of("All business modules", "Approvals (wastage, returns, audits)", "Financials & analytics", "Reports", "Staff accounts & permissions", "Business settings"),
                        "STAFF", new ArrayList<>(Perms.ALL.keySet())));
    }

    @GetMapping("/settings") public Map<String, Object> settings() {
        return Map.of("system", settings.byScope(SettingsService.SYSTEM), "business", settings.byScope(SettingsService.BUSINESS));
    }
    @PutMapping("/settings") public Map<String, String> updateSettings(@RequestBody Map<String, String> values) {
        Map<String, String> r = settings.update(SettingsService.SYSTEM, values);
        activity.log("SYSTEM_SETTINGS_UPDATED", "System Configuration", values.toString());
        return r;
    }

    @GetMapping("/logs") public List<SystemLog> logs(@RequestParam(required = false) String level) {
        return logs.findTop500ByOrderByCreatedAtDesc().stream().filter(l -> level == null || level.isBlank() || level.equalsIgnoreCase(l.getLevel())).toList();
    }
    @GetMapping("/activity") public List<UserActivityLog> activity() { return activity.recent(); }

    @GetMapping("/notifications") public Map<String, Object> notifications() {
        return Map.of("items", notifications.list("ADMIN"), "unread", notifications.unread("ADMIN"));
    }
    @PostMapping("/notifications/{id}/read") public Notification read(@PathVariable Long id) { return notifications.markRead(id, "ADMIN"); }
    @PostMapping("/notifications/read-all") public Map<String, Integer> readAll() { return Map.of("updated", notifications.markAllRead("ADMIN")); }

    @GetMapping("/tickets") public List<SupportTicket> tickets() { return ops.tickets(); }
    @PutMapping("/tickets/{id}") public SupportTicket ticket(@PathVariable Long id, @Valid @RequestBody com.sme.frostguard.dto.OpsDtos.TicketUpdateRequest r) { return ops.updateTicket(id, r); }

    @GetMapping("/demo-data") public Map<String, Object> demoStatus() { return Map.of("present", demo.hasDemoData()); }
    @DeleteMapping("/demo-data") public Map<String, Object> purgeDemo() { return demo.purge(); }
}
