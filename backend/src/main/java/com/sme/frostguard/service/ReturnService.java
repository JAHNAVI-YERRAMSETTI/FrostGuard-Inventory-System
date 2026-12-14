package com.sme.frostguard.service;

import com.sme.frostguard.dto.OpsDtos.ReturnRequest;
import com.sme.frostguard.exception.BusinessException;
import com.sme.frostguard.exception.ForbiddenException;
import com.sme.frostguard.exception.NotFoundException;
import com.sme.frostguard.model.*;
import com.sme.frostguard.model.Enums.*;
import com.sme.frostguard.repository.StockReturnRepository;
import com.sme.frostguard.repository.SupplyItemRepository;
import com.sme.frostguard.security.SecurityUtils;
import com.sme.frostguard.security.UserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Customer returns come back as PENDING and only become sellable after the Owner inspects and approves them (RESTOCK),
 * or are written off (DISCARD). Supplier returns deduct stock when approved.
 */
@Service
public class ReturnService {
    private final StockReturnRepository repo;
    private final SupplyItemRepository supplyItems;
    private final InventoryService inventory;
    private final CatalogService catalog;
    private final UserService userService;
    private final ActivityService activity;
    private final NotificationService notifications;

    public ReturnService(StockReturnRepository repo, SupplyItemRepository supplyItems, InventoryService inventory, CatalogService catalog,
                         UserService userService, ActivityService activity, NotificationService notifications) {
        this.repo = repo; this.supplyItems = supplyItems; this.inventory = inventory; this.catalog = catalog;
        this.userService = userService; this.activity = activity; this.notifications = notifications;
    }

    @Transactional
    public StockReturn record(ReturnRequest r) {
        UserPrincipal me = SecurityUtils.current();
        ReturnType type;
        try { type = ReturnType.valueOf(r.returnType().toUpperCase()); } catch (Exception e) { throw new BusinessException("Return type must be CUSTOMER or SUPPLIER"); }
        if (type == ReturnType.SUPPLIER && !me.isOwner()) throw new ForbiddenException("Only the Owner can record supplier returns");
        Batch b = inventory.batch(r.batchId());
        LocalDate date = r.returnDate() == null ? LocalDate.now() : r.returnDate();
        if (date.isAfter(LocalDate.now())) throw new BusinessException("Return date cannot be in the future");

        StockReturn sr = new StockReturn();
        sr.setReturnType(type);
        sr.setBatch(b);
        sr.setProduct(b.getProduct());
        sr.setQuantity(r.quantity());
        sr.setReturnDate(date);
        sr.setReason(r.reason());
        sr.setUnitCost(b.getUnitCost());
        sr.setRecordedBy(userService.currentUser());
        sr.setDemo(b.isDemo());

        if (type == ReturnType.CUSTOMER) {
            if (r.customerId() == null) throw new BusinessException("Select the customer returning the stock");
            Customer c = catalog.customer(r.customerId());
            sr.setCustomer(c);
            sr.setUnitPrice(b.getProduct().getSellingPrice());
            if (r.supplyItemId() != null) {
                SupplyItem si = supplyItems.findById(r.supplyItemId()).orElseThrow(() -> NotFoundException.of("Supply item", r.supplyItemId()));
                if (!si.getSupply().getCustomer().getId().equals(c.getId())) throw new BusinessException("That supply was made to a different customer");
                if (!si.getBatch().getId().equals(b.getId())) throw new BusinessException("The returned batch does not match the supplied batch");
                long already = repo.sumReturnedForSupplyItem(si.getId());
                if (already + r.quantity() > si.getQuantity())
                    throw new BusinessException("Only " + (si.getQuantity() - already) + " of this supply line can still be returned");
                sr.setSupplyItem(si);
                sr.setUnitPrice(si.getSellingPrice());
            }
        } else {
            if (r.supplierId() == null) throw new BusinessException("Select the supplier");
            sr.setSupplier(catalog.supplier(r.supplierId()));
            if (r.quantity() > b.getAvailableQuantity()) throw new BusinessException("Batch " + b.getBatchNumber() + " has only " + b.getAvailableQuantity() + " available");
        }
        sr = repo.save(sr);
        activity.log("RETURN_RECORDED", "Returns", type + " return of " + r.quantity() + " " + b.getProduct().getName() + " batch " + b.getBatchNumber() + " (pending inspection)");
        notifications.pending("RETURN", "Return awaiting inspection: " + b.getProduct().getName(),
                r.quantity() + " " + b.getProduct().getUnit().getAbbreviation() + " " + type.name().toLowerCase() + " return recorded by " + me.getFullName() + ".",
                "/app/returns?status=PENDING", "RETURN_" + sr.getId());
        return sr;
    }

    /** decision: RESTOCK | DISCARD (customer), APPROVE (supplier), REJECT */
    @Transactional
    public StockReturn decide(Long id, String decision, String note) {
        StockReturn sr = get(id);
        if (sr.getStatus() != ReturnStatus.PENDING) throw new BusinessException("This return is already " + sr.getStatus());
        String d = decision.toUpperCase();
        Batch b = sr.getBatch();
        switch (d) {
            case "REJECT" -> sr.setStatus(ReturnStatus.REJECTED);
            case "RESTOCK" -> {
                if (sr.getReturnType() != ReturnType.CUSTOMER) throw new BusinessException("Restock applies to customer returns");
                if (!b.getExpiryDate().isAfter(LocalDate.now())) throw new BusinessException("Batch " + b.getBatchNumber() + " is expired; returned stock cannot be restocked. Discard it instead.");
                inventory.applyChange(b, MovementType.CUSTOMER_RETURN, sr.getQuantity(), "Customer return #" + sr.getId() + " inspected and restocked" + (note == null ? "" : ": " + note), "RETURN", sr.getId(), null);
                sr.setStatus(ReturnStatus.APPROVED_RESTOCK);
                bumpSupplyItem(sr);
            }
            case "DISCARD" -> {
                if (sr.getReturnType() != ReturnType.CUSTOMER) throw new BusinessException("Discard applies to customer returns");
                sr.setStatus(ReturnStatus.APPROVED_DISCARD); // never re-enters stock; valued as return loss
                bumpSupplyItem(sr);
            }
            case "APPROVE" -> {
                if (sr.getReturnType() != ReturnType.SUPPLIER) throw new BusinessException("Use RESTOCK or DISCARD for customer returns");
                inventory.applyChange(b, MovementType.SUPPLIER_RETURN, -sr.getQuantity(), "Returned to supplier " + sr.getSupplier().getName() + " (#" + sr.getId() + ")", "RETURN", sr.getId(), null);
                sr.setStatus(ReturnStatus.APPROVED);
            }
            default -> throw new BusinessException("Decision must be RESTOCK, DISCARD, APPROVE or REJECT");
        }
        sr.setApprovedBy(userService.currentUser());
        sr.setDecidedAt(LocalDateTime.now());
        sr.setInspectionNote(note);
        activity.log("RETURN_" + d, "Returns", "Return #" + sr.getId() + " " + d.toLowerCase() + (note == null ? "" : ": " + note));
        notifications.checkProduct(b.getProduct().getId());
        return sr;
    }

    private void bumpSupplyItem(StockReturn sr) {
        if (sr.getSupplyItem() != null) {
            SupplyItem si = sr.getSupplyItem();
            si.setReturnedQuantity((si.getReturnedQuantity() == null ? 0 : si.getReturnedQuantity()) + sr.getQuantity());
        }
    }

    public List<StockReturn> list() {
        UserPrincipal me = SecurityUtils.current();
        if (me.isStaff()) return repo.findByRecordedBy_IdOrderByReturnDateDesc(me.getId());
        return repo.findAllByOrderByReturnDateDescIdDesc();
    }

    public StockReturn get(Long id) { return repo.findById(id).orElseThrow(() -> NotFoundException.of("Return", id)); }
}
