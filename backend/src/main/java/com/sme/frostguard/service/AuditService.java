package com.sme.frostguard.service;

import com.sme.frostguard.dto.OpsDtos.AuditCount;
import com.sme.frostguard.dto.OpsDtos.AuditCreateRequest;
import com.sme.frostguard.exception.BusinessException;
import com.sme.frostguard.exception.NotFoundException;
import com.sme.frostguard.model.*;
import com.sme.frostguard.model.Enums.AuditStatus;
import com.sme.frostguard.model.Enums.MovementType;
import com.sme.frostguard.repository.BatchRepository;
import com.sme.frostguard.repository.StockAuditRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** Physical stock audits: snapshot system quantities, enter physical counts, then apply authorised corrections. */
@Service
public class AuditService {
    private final StockAuditRepository repo;
    private final BatchRepository batches;
    private final InventoryService inventory;
    private final CatalogService catalog;
    private final UserService userService;
    private final ActivityService activity;

    public AuditService(StockAuditRepository repo, BatchRepository batches, InventoryService inventory, CatalogService catalog,
                        UserService userService, ActivityService activity) {
        this.repo = repo; this.batches = batches; this.inventory = inventory; this.catalog = catalog;
        this.userService = userService; this.activity = activity;
    }

    @Transactional
    public StockAudit create(AuditCreateRequest r) {
        StockAudit a = new StockAudit();
        a.setAuditDate(r.auditDate() == null ? LocalDate.now() : r.auditDate());
        a.setRemarks(r.remarks());
        a.setCreatedBy(userService.currentUser());
        List<Batch> list;
        if (r.locationId() != null) {
            a.setLocation(catalog.location(r.locationId()));
            list = batches.findByLocation_IdOrderByExpiryDateAsc(r.locationId()).stream().filter(b -> b.getAvailableQuantity() > 0).toList();
        } else {
            list = batches.findByAvailableQuantityGreaterThanOrderByExpiryDateAsc(0);
        }
        if (list.isEmpty()) throw new BusinessException("There is no stock to audit in the selected location");
        for (Batch b : list) {
            StockAuditItem i = new StockAuditItem();
            i.setAudit(a);
            i.setBatch(b);
            i.setSystemQuantity(b.getAvailableQuantity());
            a.getItems().add(i);
        }
        a = repo.save(a);
        activity.log("AUDIT_STARTED", "Stock Audit", "Audit #" + a.getId() + " started for " + (a.getLocation() == null ? "all locations" : a.getLocation().getName()) + " (" + list.size() + " batches)");
        return a;
    }

    @Transactional
    public StockAudit saveCounts(Long id, List<AuditCount> counts) {
        StockAudit a = get(id);
        if (a.getStatus() != AuditStatus.DRAFT) throw new BusinessException("Audit #" + id + " is " + a.getStatus() + " and cannot be edited");
        for (AuditCount c : counts) {
            StockAuditItem i = a.getItems().stream().filter(x -> x.getId().equals(c.itemId())).findFirst()
                    .orElseThrow(() -> new BusinessException("Audit line " + c.itemId() + " not found"));
            i.setPhysicalQuantity(c.physicalQuantity());
            i.setDifference(c.physicalQuantity() - i.getSystemQuantity());
            i.setReason(c.reason());
        }
        return repo.save(a);
    }

    @Transactional
    public StockAudit complete(Long id) {
        StockAudit a = get(id);
        if (a.getStatus() != AuditStatus.DRAFT) throw new BusinessException("Audit #" + id + " is already " + a.getStatus());
        long missing = a.getItems().stream().filter(i -> i.getPhysicalQuantity() == null).count();
        if (missing > 0) throw new BusinessException(missing + " batch(es) have no physical count yet");
        int corrections = 0;
        for (StockAuditItem i : a.getItems()) {
            // stock may have moved since the audit started: correct against the batch's quantity right now
            int current = i.getBatch().getAvailableQuantity() == null ? 0 : i.getBatch().getAvailableQuantity();
            int delta = i.getPhysicalQuantity() - current;
            if (delta != 0) {
                if ((i.getReason() == null || i.getReason().isBlank())) throw new BusinessException("Enter a reason for the difference in batch " + i.getBatch().getBatchNumber());
                inventory.applyChange(i.getBatch(), MovementType.AUDIT_CORRECTION, delta,
                        "Audit #" + a.getId() + ": system " + current + ", physical " + i.getPhysicalQuantity() + " – " + i.getReason(), "AUDIT", a.getId(), null);
                i.setApplied(true);
                corrections++;
            }
            i.setSystemQuantity(current);
            i.setDifference(delta);
        }
        a.setStatus(AuditStatus.COMPLETED);
        a.setCompletedBy(userService.currentUser());
        a.setCompletedAt(LocalDateTime.now());
        activity.log("AUDIT_COMPLETED", "Stock Audit", "Audit #" + a.getId() + " completed with " + corrections + " correction(s)");
        return a;
    }

    @Transactional
    public StockAudit cancel(Long id) {
        StockAudit a = get(id);
        if (a.getStatus() != AuditStatus.DRAFT) throw new BusinessException("Only draft audits can be cancelled");
        a.setStatus(AuditStatus.CANCELLED);
        activity.log("AUDIT_CANCELLED", "Stock Audit", "Audit #" + a.getId() + " cancelled");
        return a;
    }

    public List<StockAudit> list() { return repo.findAllByOrderByAuditDateDescIdDesc(); }
    public StockAudit get(Long id) { return repo.findById(id).orElseThrow(() -> NotFoundException.of("Audit", id)); }
}
