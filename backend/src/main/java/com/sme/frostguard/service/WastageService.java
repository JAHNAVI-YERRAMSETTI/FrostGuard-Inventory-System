package com.sme.frostguard.service;

import com.sme.frostguard.dto.OpsDtos.WastageRequest;
import com.sme.frostguard.exception.BusinessException;
import com.sme.frostguard.exception.ForbiddenException;
import com.sme.frostguard.exception.NotFoundException;
import com.sme.frostguard.model.*;
import com.sme.frostguard.model.Enums.*;
import com.sme.frostguard.repository.WastageRepository;
import com.sme.frostguard.security.SecurityUtils;
import com.sme.frostguard.security.UserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** Wastage / loss. Approved wastage deducts the batch and is valued at the batch's actual unit cost. */
@Service
public class WastageService {
    private final WastageRepository repo;
    private final InventoryService inventory;
    private final UserService userService;
    private final ActivityService activity;
    private final SettingsService settings;
    private final NotificationService notifications;

    public WastageService(WastageRepository repo, InventoryService inventory, UserService userService, ActivityService activity,
                          SettingsService settings, NotificationService notifications) {
        this.repo = repo; this.inventory = inventory; this.userService = userService; this.activity = activity;
        this.settings = settings; this.notifications = notifications;
    }

    @Transactional
    public Wastage report(WastageRequest r) {
        UserPrincipal me = SecurityUtils.current();
        Batch b = inventory.batch(r.batchId());
        WastageReason reason;
        try { reason = WastageReason.valueOf(r.reason().toUpperCase()); }
        catch (Exception e) { throw new BusinessException("Unknown wastage reason"); }
        if (r.quantity() > b.getAvailableQuantity()) throw new BusinessException("Batch " + b.getBatchNumber() + " has only " + b.getAvailableQuantity() + " available");
        LocalDate date = r.wastageDate() == null ? LocalDate.now() : r.wastageDate();
        if (date.isAfter(LocalDate.now())) throw new BusinessException("Wastage date cannot be in the future");

        Wastage w = new Wastage();
        w.setProduct(b.getProduct());
        w.setBatch(b);
        w.setQuantity(r.quantity());
        w.setReason(reason);
        w.setWastageDate(date);
        w.setUnitCost(b.getUnitCost());
        w.setEstimatedLoss(b.getUnitCost().multiply(BigDecimal.valueOf(r.quantity())));
        w.setRemarks(r.remarks());
        w.setReportedBy(userService.currentUser());
        w.setDemo(b.isDemo());
        w = repo.save(w);
        activity.log("WASTAGE_REPORTED", "Wastage", r.quantity() + " of " + b.getProduct().getName() + " batch " + b.getBatchNumber() + " – " + reason);

        boolean needsApproval = settings.getBool("wastage.approvalRequired") && !me.isOwner();
        if (needsApproval) {
            notifications.pending("WASTAGE", "Wastage awaiting approval: " + b.getProduct().getName(),
                    me.getFullName() + " reported " + r.quantity() + " " + b.getProduct().getUnit().getAbbreviation() + " (" + reason + ") from batch " + b.getBatchNumber() + ".",
                    "/app/wastage?status=PENDING", "WASTE_" + w.getId());
        } else {
            apply(w, "Auto-approved (" + (me.isOwner() ? "recorded by Owner" : "approval not required") + ")");
        }
        return w;
    }

    @Transactional
    public Wastage approve(Long id, String note) {
        Wastage w = get(id);
        if (w.getStatus() != ApprovalStatus.PENDING) throw new BusinessException("This wastage report is already " + w.getStatus());
        if (w.getReportedBy() != null && w.getReportedBy().getId().equals(SecurityUtils.currentUserId()) && !SecurityUtils.current().isOwner())
            throw new ForbiddenException("You cannot approve your own wastage report");
        apply(w, note);
        activity.log("WASTAGE_APPROVED", "Wastage", "Approved wastage #" + w.getId() + ", loss Rs " + w.getEstimatedLoss());
        return w;
    }

    private void apply(Wastage w, String note) {
        Batch b = w.getBatch();
        if (w.getQuantity() > b.getAvailableQuantity()) throw new BusinessException("Batch " + b.getBatchNumber() + " now has only " + b.getAvailableQuantity() + " available. Reject this report and submit a corrected one.");
        MovementType type = switch (w.getReason()) {
            case EXPIRED -> MovementType.EXPIRED;
            case DAMAGED_PACKAGING, TEMPERATURE_DAMAGE, THAWED_SPOILED -> MovementType.DAMAGED;
            default -> MovementType.WASTAGE;
        };
        inventory.applyChange(b, type, -w.getQuantity(), "Wastage #" + w.getId() + " (" + w.getReason() + ")" + (w.getRemarks() == null ? "" : ": " + w.getRemarks()), "WASTAGE", w.getId(), null);
        w.setStatus(ApprovalStatus.APPROVED);
        w.setApprovedBy(userService.currentUser());
        w.setDecidedAt(LocalDateTime.now());
        w.setDecisionNote(note);
        notifications.checkProduct(b.getProduct().getId());
    }

    @Transactional
    public Wastage reject(Long id, String note) {
        Wastage w = get(id);
        if (w.getStatus() != ApprovalStatus.PENDING) throw new BusinessException("This wastage report is already " + w.getStatus());
        w.setStatus(ApprovalStatus.REJECTED);
        w.setApprovedBy(userService.currentUser());
        w.setDecidedAt(LocalDateTime.now());
        w.setDecisionNote(note);
        activity.log("WASTAGE_REJECTED", "Wastage", "Rejected wastage #" + w.getId() + (note == null ? "" : ": " + note));
        return w;
    }

    public List<Wastage> list() {
        UserPrincipal me = SecurityUtils.current();
        if (me.isStaff()) return repo.findByReportedBy_IdOrderByWastageDateDesc(me.getId());
        return repo.findAllByOrderByWastageDateDescIdDesc();
    }

    public Wastage get(Long id) { return repo.findById(id).orElseThrow(() -> NotFoundException.of("Wastage", id)); }
}
