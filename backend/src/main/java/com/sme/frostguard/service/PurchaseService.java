package com.sme.frostguard.service;

import com.sme.frostguard.dto.StockDtos.PurchaseItemRequest;
import com.sme.frostguard.dto.StockDtos.PurchaseRequest;
import com.sme.frostguard.exception.BusinessException;
import com.sme.frostguard.exception.NotFoundException;
import com.sme.frostguard.model.*;
import com.sme.frostguard.model.Enums.MovementType;
import com.sme.frostguard.repository.PurchaseRepository;
import com.sme.frostguard.repository.StockMovementRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Purchases from suppliers. Each purchase line registers a batch through the inventory engine. */
@Service
public class PurchaseService {
    private final PurchaseRepository purchases;
    private final StockMovementRepository movements;
    private final InventoryService inventory;
    private final CatalogService catalog;
    private final UserService userService;
    private final ActivityService activity;
    private final NotificationService notifications;

    public PurchaseService(PurchaseRepository purchases, StockMovementRepository movements, InventoryService inventory, CatalogService catalog,
                           UserService userService, ActivityService activity, NotificationService notifications) {
        this.purchases = purchases; this.movements = movements; this.inventory = inventory; this.catalog = catalog;
        this.userService = userService; this.activity = activity; this.notifications = notifications;
    }

    @Transactional
    public Purchase create(PurchaseRequest r) {
        Supplier s = catalog.supplier(r.supplierId());
        if (!s.isActive()) throw new BusinessException("Supplier " + s.getName() + " is inactive");
        if (r.purchaseDate().isAfter(LocalDate.now())) throw new BusinessException("Purchase date cannot be in the future");
        Purchase p = newPurchase(s, r.invoiceNumber(), r.purchaseDate(), r.remarks());
        for (PurchaseItemRequest it : r.items()) {
            Product prod = catalog.product(it.productId());
            StorageLocation loc = it.locationId() == null ? null : catalog.location(it.locationId());
            addLine(p, prod, it.batchNumber(), it.quantity(), it.unitCost() == null ? prod.getPurchasePrice() : it.unitCost(),
                    it.manufacturingDate(), r.purchaseDate(), it.expiryDate(), loc, r.invoiceNumber(), null);
        }
        finish(p);
        return p;
    }

    /** used by single stock-in with a supplier */
    @Transactional
    public Batch createSingle(Supplier s, Product prod, String batchNo, int qty, BigDecimal cost, LocalDate mfg, LocalDate received,
                              LocalDate expiry, StorageLocation loc, String invoice, String remarks) {
        if (!s.isActive()) throw new BusinessException("Supplier " + s.getName() + " is inactive");
        Purchase p = newPurchase(s, invoice, received == null ? LocalDate.now() : received, remarks);
        Batch b = addLine(p, prod, batchNo, qty, cost, mfg, p.getPurchaseDate(), expiry, loc, invoice, remarks);
        finish(p);
        return b;
    }

    private Purchase newPurchase(Supplier s, String invoice, LocalDate date, String remarks) {
        Purchase p = new Purchase();
        p.setSupplier(s);
        p.setInvoiceNumber(invoice);
        p.setPurchaseDate(date);
        p.setRemarks(remarks);
        p.setCreatedBy(userService.currentUser());
        p.setDemo(s.isDemo());
        return purchases.save(p);
    }

    private Batch addLine(Purchase p, Product prod, String batchNo, int qty, BigDecimal cost, LocalDate mfg, LocalDate received,
                          LocalDate expiry, StorageLocation loc, String invoice, String remarks) {
        Batch b = inventory.receive(prod, batchNo, p.getSupplier(), mfg, received, expiry, qty, cost, loc, invoice, remarks,
                "PURCHASE", p.getId(), "Purchase #" + p.getId() + " from " + p.getSupplier().getName() + (invoice == null ? "" : " inv " + invoice));
        PurchaseItem i = new PurchaseItem();
        i.setPurchase(p);
        i.setProduct(prod);
        i.setBatch(b);
        i.setQuantity(qty);
        i.setUnitCost(cost);
        i.setLineTotal(cost.multiply(BigDecimal.valueOf(qty)));
        p.getItems().add(i);
        return b;
    }

    private void finish(Purchase p) {
        p.setTotalAmount(p.getItems().stream().map(PurchaseItem::getLineTotal).reduce(BigDecimal.ZERO, BigDecimal::add));
        purchases.save(p);
        activity.log("PURCHASE_RECORDED", "Purchases", "Purchase #" + p.getId() + " from " + p.getSupplier().getName() + ", " + p.getItems().size()
                + " item(s), Rs " + p.getTotalAmount() + (p.getInvoiceNumber() == null ? "" : ", invoice " + p.getInvoiceNumber()));
        p.getItems().forEach(i -> notifications.checkProduct(i.getProduct().getId()));
    }

    @Transactional
    public Purchase cancel(Long id, String reason) {
        Purchase p = get(id);
        if (p.getStatus() == Enums.TxnStatus.CANCELLED) throw new BusinessException("Purchase is already cancelled");
        for (PurchaseItem i : p.getItems()) {
            Batch b = i.getBatch();
            long otherMoves = movements.findByBatch_IdOrderByCreatedAtAsc(b.getId()).stream()
                    .filter(m -> !(m.getMovementType() == MovementType.STOCK_IN && "PURCHASE".equals(m.getReferenceType()) && p.getId().equals(m.getReferenceId())))
                    .count();
            if (otherMoves > 0 || b.getAvailableQuantity() < i.getQuantity())
                throw new BusinessException("Stock from batch " + b.getBatchNumber() + " has already been used or moved. The purchase cannot be cancelled; record a supplier return instead.");
        }
        for (PurchaseItem i : p.getItems()) {
            inventory.applyChange(i.getBatch(), MovementType.REVERSAL, -i.getQuantity(), "Purchase #" + p.getId() + " cancelled: " + reason, "PURCHASE", p.getId(), null);
        }
        p.setStatus(Enums.TxnStatus.CANCELLED);
        p.setRemarks((p.getRemarks() == null ? "" : p.getRemarks() + " | ") + "Cancelled: " + reason);
        activity.log("PURCHASE_CANCELLED", "Purchases", "Purchase #" + p.getId() + " cancelled: " + reason);
        return p;
    }

    public List<Purchase> list(LocalDate from, LocalDate to) {
        if (from != null && to != null) return purchases.findByPurchaseDateBetweenOrderByPurchaseDateDesc(from, to);
        return purchases.findAllByOrderByPurchaseDateDescIdDesc();
    }

    public Purchase get(Long id) { return purchases.findById(id).orElseThrow(() -> NotFoundException.of("Purchase", id)); }
}
