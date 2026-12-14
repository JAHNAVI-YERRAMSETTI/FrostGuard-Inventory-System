package com.sme.frostguard.controller;

import com.sme.frostguard.util.Access;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;

import com.sme.frostguard.dto.OpsDtos.ExpenseRequest;
import com.sme.frostguard.model.Expense;
import com.sme.frostguard.service.*;

/** Dashboards, supply analytics, profit & loss and expenses. */
@RestController
@RequestMapping("/api")
public class FinanceController {
    private final AnalyticsService analytics;
    private final OperationsService ops;
    public FinanceController(AnalyticsService analytics, OperationsService ops) { this.analytics = analytics; this.ops = ops; }

    @PreAuthorize(Access.OWNER_OR_ADMIN) @GetMapping("/dashboard/owner") public Map<String, Object> owner() { return analytics.ownerDashboard(); }
    @PreAuthorize("hasRole('STAFF')") @GetMapping("/dashboard/staff") public Map<String, Object> staff() { return analytics.staffDashboard(); }

    @PreAuthorize(Access.OWNER_OR_ADMIN) @GetMapping("/analytics/supply")
    public Map<String, Object> supply(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                      @RequestParam(defaultValue = "day") String groupBy,
                                      @RequestParam(required = false) Long categoryId, @RequestParam(required = false) Long customerId) {
        LocalDate t = to == null ? LocalDate.now() : to;
        LocalDate f = from == null ? t.minusDays(29) : from;
        if (f.isAfter(t)) throw new IllegalArgumentException("'From' date must be before 'To' date");
        return analytics.supplyAnalytics(f, t, List.of("day", "week", "month").contains(groupBy) ? groupBy : "day", categoryId, customerId);
    }

    @PreAuthorize(Access.OWNER_OR_ADMIN) @GetMapping("/financials/profit-loss")
    public Map<String, Object> pl(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                  @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        LocalDate t = to == null ? LocalDate.now() : to;
        LocalDate f = from == null ? t.withDayOfMonth(1) : from;
        if (f.isAfter(t)) throw new IllegalArgumentException("'From' date must be before 'To' date");
        return analytics.profitAndLoss(f, t);
    }

    @PreAuthorize(Access.OWNER_OR_ADMIN) @GetMapping("/expenses")
    public List<Expense> expenses(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                  @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) { return ops.listExpenses(from, to); }
    @PreAuthorize(Access.OWNER) @PostMapping("/expenses") public ResponseEntity<Expense> create(@Valid @RequestBody ExpenseRequest r) { return ResponseEntity.status(HttpStatus.CREATED).body(ops.saveExpense(null, r)); }
    @PreAuthorize(Access.OWNER) @PutMapping("/expenses/{id}") public Expense update(@PathVariable Long id, @Valid @RequestBody ExpenseRequest r) { return ops.saveExpense(id, r); }
    @PreAuthorize(Access.OWNER) @DeleteMapping("/expenses/{id}") public ResponseEntity<Void> delete(@PathVariable Long id) { ops.deleteExpense(id); return ResponseEntity.noContent().build(); }
}
