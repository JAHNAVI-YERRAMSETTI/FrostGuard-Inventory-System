package com.sme.frostguard.service;

import com.sme.frostguard.dto.OpsDtos.*;
import com.sme.frostguard.exception.BusinessException;
import com.sme.frostguard.exception.NotFoundException;
import com.sme.frostguard.model.*;
import com.sme.frostguard.repository.ExpenseRepository;
import com.sme.frostguard.repository.SupportTicketRepository;
import com.sme.frostguard.repository.TemperatureLogRepository;
import com.sme.frostguard.security.SecurityUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** Temperature logs, expenses and technical support tickets. */
@Service
public class OperationsService {
    private final TemperatureLogRepository temps;
    private final ExpenseRepository expenses;
    private final SupportTicketRepository tickets;
    private final CatalogService catalog;
    private final UserService userService;
    private final ActivityService activity;
    private final NotificationService notifications;

    public OperationsService(TemperatureLogRepository temps, ExpenseRepository expenses, SupportTicketRepository tickets, CatalogService catalog,
                             UserService userService, ActivityService activity, NotificationService notifications) {
        this.temps = temps; this.expenses = expenses; this.tickets = tickets; this.catalog = catalog;
        this.userService = userService; this.activity = activity; this.notifications = notifications;
    }

    // ---------------- temperature ----------------
    @Transactional
    public TemperatureLog recordTemperature(TemperatureRequest r) {
        StorageLocation l = catalog.location(r.locationId());
        if (!l.isActive()) throw new BusinessException(l.getName() + " is inactive");
        LocalDateTime at = r.recordedAt() == null ? LocalDateTime.now() : r.recordedAt();
        if (at.isAfter(LocalDateTime.now().plusMinutes(5))) throw new BusinessException("Reading time cannot be in the future");
        TemperatureLog t = new TemperatureLog();
        t.setLocation(l);
        t.setTemperature(r.temperature());
        t.setRecordedAt(at);
        t.setRemarks(r.remarks());
        t.setRecordedBy(userService.currentUser());
        boolean out = (l.getMinTemp() != null && r.temperature().compareTo(l.getMinTemp()) < 0)
                || (l.getMaxTemp() != null && r.temperature().compareTo(l.getMaxTemp()) > 0);
        t.setOutOfRange(out);
        t.setDemo(l.isDemo());
        t = temps.save(t);
        activity.log("TEMPERATURE_RECORDED", "Storage", l.getName() + ": " + r.temperature() + "°C" + (out ? " (OUT OF RANGE)" : ""));
        if (out) notifications.temperatureAlert(t);
        return t;
    }

    public List<TemperatureLog> temperatures(Long locationId) {
        return locationId == null ? temps.findTop300ByOrderByRecordedAtDesc() : temps.findByLocation_IdOrderByRecordedAtDesc(locationId);
    }

    // ---------------- expenses ----------------
    @Transactional
    public Expense saveExpense(Long id, ExpenseRequest r) {
        Expense e = id == null ? new Expense() : expenses.findById(id).orElseThrow(() -> NotFoundException.of("Expense", id));
        if (r.expenseDate().isAfter(LocalDate.now())) throw new BusinessException("Expense date cannot be in the future");
        String before = id == null ? null : e.getCategory() + " Rs " + e.getAmount() + " on " + e.getExpenseDate();
        e.setCategory(r.category().toUpperCase());
        e.setAmount(r.amount());
        e.setExpenseDate(r.expenseDate());
        e.setDescription(r.description());
        if (id == null) e.setCreatedBy(userService.currentUser());
        e = expenses.save(e);
        activity.log(id == null ? "EXPENSE_RECORDED" : "EXPENSE_UPDATED", "Financials",
                (before == null ? "" : before + " -> ") + e.getCategory() + " Rs " + e.getAmount() + " on " + e.getExpenseDate());
        return e;
    }

    @Transactional
    public void deleteExpense(Long id) {
        Expense e = expenses.findById(id).orElseThrow(() -> NotFoundException.of("Expense", id));
        expenses.delete(e);
        activity.log("EXPENSE_DELETED", "Financials", e.getCategory() + " Rs " + e.getAmount() + " on " + e.getExpenseDate() + " (" + e.getDescription() + ")");
    }

    public List<Expense> listExpenses(LocalDate from, LocalDate to) {
        return from != null && to != null ? expenses.findByExpenseDateBetweenOrderByExpenseDateDesc(from, to) : expenses.findAllByOrderByExpenseDateDescIdDesc();
    }

    // ---------------- support tickets ----------------
    @Transactional
    public SupportTicket raiseTicket(TicketRequest r) {
        SupportTicket t = new SupportTicket();
        t.setSubject(r.subject());
        t.setDescription(r.description());
        t.setPriority(r.priority() == null ? "MEDIUM" : r.priority().toUpperCase());
        t.setRaisedBy(userService.currentUser());
        t = tickets.save(t);
        activity.log("TICKET_RAISED", "Support", "#" + t.getId() + " " + t.getSubject());
        notifications.raise("SYSTEM", Enums.Severity.INFO, "New support ticket #" + t.getId(), t.getSubject(), "/admin/support", "TICKET_" + t.getId(), "ADMIN");
        return t;
    }

    @Transactional
    public SupportTicket updateTicket(Long id, TicketUpdateRequest r) {
        SupportTicket t = tickets.findById(id).orElseThrow(() -> NotFoundException.of("Ticket", id));
        t.setStatus(Enums.TicketStatus.valueOf(r.status().toUpperCase()));
        if (r.response() != null) t.setResponse(r.response());
        t.setHandledBy(userService.currentUser());
        activity.log("TICKET_UPDATED", "Support", "#" + t.getId() + " -> " + t.getStatus());
        return t;
    }

    public List<SupportTicket> tickets() {
        var me = SecurityUtils.current();
        return me.isAdmin() ? tickets.findAllByOrderByCreatedAtDesc() : tickets.findByRaisedBy_IdOrderByCreatedAtDesc(me.getId());
    }
}
