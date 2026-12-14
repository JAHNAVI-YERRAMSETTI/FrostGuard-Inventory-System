package com.sme.frostguard.controller;

import com.sme.frostguard.util.Access;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;

import com.sme.frostguard.dto.OpsDtos.TicketRequest;
import com.sme.frostguard.model.*;
import com.sme.frostguard.repository.StockMovementRepository;
import com.sme.frostguard.security.SecurityUtils;
import com.sme.frostguard.service.*;

/** Owner settings & notifications, activity logs, support tickets. */
@RestController
@RequestMapping("/api")
public class AccountController {
    private final SettingsService settings;
    private final NotificationService notifications;
    private final ActivityService activity;
    private final OperationsService ops;
    private final DemoDataService demo;
    private final StockMovementRepository movements;

    public AccountController(SettingsService settings, NotificationService notifications, ActivityService activity, OperationsService ops,
                             DemoDataService demo, StockMovementRepository movements) {
        this.settings = settings; this.notifications = notifications; this.activity = activity; this.ops = ops; this.demo = demo; this.movements = movements;
    }

    @PreAuthorize(Access.OWNER_OR_ADMIN) @GetMapping("/settings/business") public List<AppSetting> business() { return settings.byScope(SettingsService.BUSINESS); }
    @PreAuthorize(Access.OWNER) @PutMapping("/settings/business") public Map<String, String> updateBusiness(@RequestBody Map<String, String> values) {
        Map<String, String> r = settings.update(SettingsService.BUSINESS, values);
        activity.log("BUSINESS_SETTINGS_UPDATED", "Settings", values.keySet().toString());
        notifications.refreshAll();
        return r;
    }
    @PreAuthorize(Access.OWNER) @GetMapping("/settings/demo-data") public Map<String, Object> demoStatus() { return Map.of("present", demo.hasDemoData()); }
    @PreAuthorize(Access.OWNER) @DeleteMapping("/settings/demo-data") public Map<String, Object> purgeDemo() { return demo.purge(); }

    @PreAuthorize(Access.OWNER) @GetMapping("/notifications")
    public Map<String, Object> notifications(@RequestParam(defaultValue = "false") boolean refresh) {
        if (refresh) notifications.refreshAll();
        return Map.of("items", notifications.list("OWNER"), "unread", notifications.unread("OWNER"));
    }
    @PreAuthorize(Access.OWNER) @PostMapping("/notifications/{id}/read") public Notification read(@PathVariable Long id) { return notifications.markRead(id, "OWNER"); }
    @PreAuthorize(Access.OWNER) @PostMapping("/notifications/read-all") public Map<String, Integer> readAll() { return Map.of("updated", notifications.markAllRead("OWNER")); }

    @PreAuthorize(Access.OWNER_OR_ADMIN) @GetMapping("/activity") public List<UserActivityLog> all() { return activity.recent(); }
    @PreAuthorize(Access.AUTH) @GetMapping("/activity/me")
    public Map<String, Object> mine() {
        Long id = SecurityUtils.currentUserId();
        return Map.of("activity", activity.forUser(id), "movements", movements.findByUser_IdOrderByCreatedAtDesc(id).stream().limit(200).toList());
    }

    @PreAuthorize(Access.AUTH) @GetMapping("/support") public List<SupportTicket> tickets() { return ops.tickets(); }
    @PreAuthorize("hasAnyRole('OWNER','STAFF')") @PostMapping("/support") public ResponseEntity<SupportTicket> raise(@Valid @RequestBody TicketRequest r) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ops.raiseTicket(r));
    }
}
