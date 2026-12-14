package com.sme.frostguard.service;

import com.sme.frostguard.dto.StockDtos.*;
import com.sme.frostguard.exception.BusinessException;
import com.sme.frostguard.exception.ForbiddenException;
import com.sme.frostguard.exception.NotFoundException;
import com.sme.frostguard.model.*;
import com.sme.frostguard.model.Enums.BatchStatus;
import com.sme.frostguard.model.Enums.MovementType;
import com.sme.frostguard.repository.*;
import com.sme.frostguard.security.SecurityUtils;
import com.sme.frostguard.security.UserPrincipal;
import com.sme.frostguard.util.Perms;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Core stock engine. Every quantity change goes through {@link #applyChange} which validates
 * non-negative stock and writes an immutable stock_movements row (previous / change / resulting).
 */
@Service
public class InventoryService {
    private final BatchRepository batches;
    private final ProductRepository products;
    private final StockMovementRepository movements;
    private final SupplyRepository supplies;
    private final StockTransferRepository transfers;
    private final StockReturnRepository returns;
    private final PurchaseRepository purchases;
    private final CatalogService catalog;
    private final UserService userService;
    private final ActivityService activity;
    private final RiskService risk;
    private final NotificationService notifications;

    public InventoryService(BatchRepository batches, ProductRepository products, StockMovementRepository movements,
                            SupplyRepository supplies, StockTransferRepository transfers, StockReturnRepository returns,
                            PurchaseRepository purchases, CatalogService catalog, UserService userService, ActivityService activity,
                            RiskService risk, NotificationService notifications) {
        this.batches = batches; this.products = products; this.movements = movements; this.supplies = supplies;
        this.transfers = transfers; this.returns = returns; this.purchases = purchases; this.catalog = catalog;
        this.userService = userService; this.activity = activity; this.risk = risk; this.notifications = notifications;
    }

    // =====================================================================================
    // Low-level movement
    // =====================================================================================

    public StockMovement applyChange(Batch b, MovementType type, int change, String reason, String refType, Long refId, Long reversalOf) {
        int prev = b.getAvailableQuantity();
        int result = prev + change;
        if (result < 0) {
            throw new BusinessException("Not enough stock in batch " + b.getBatchNumber() + " of " + b.getProduct().getName()
                    + ": available " + prev + ", requested " + (-change));
        }
        b.setAvailableQuantity(result);
        if (result == 0 && b.getStatus() == BatchStatus.ACTIVE) b.setStatus(BatchStatus.DEPLETED);
        if (result > 0 && b.getStatus() == BatchStatus.DEPLETED) b.setStatus(BatchStatus.ACTIVE);
        batches.save(b);
        StockMovement m = new StockMovement();
        m.setProduct(b.getProduct());
        m.setBatch(b);
        m.setMovementType(type);
        m.setPreviousQuantity(prev);
        m.setChangeQuantity(change);
        m.setResultingQuantity(result);
        m.setReason(reason);
        m.setReferenceType(refType);
        m.setReferenceId(refId);
        m.setReversalOf(reversalOf);
        m.setUser(userService.currentUserOrNull());
        m.setDemo(b.isDemo());
        return movements.save(m);
    }

    public Batch batch(Long id) { return batches.findById(id).orElseThrow(() -> NotFoundException.of("Batch", id)); }

    // =====================================================================================
    // Stock in
    // =====================================================================================

    /** Creates (or tops up) a batch and records the STOCK_IN movement. Used by stock-in, purchases and imports. */
    public Batch receive(Product product, String batchNumber, Supplier supplier, LocalDate mfg, LocalDate received, LocalDate expiry,
                         int qty, BigDecimal unitCost, StorageLocation location, String invoiceRef, String remarks,
                         String refType, Long refId, String reason) {
        if (!product.isActive()) throw new BusinessException("Product " + product.getName() + " is inactive. Activate it before receiving stock.");
        if (qty <= 0) throw new BusinessException("Quantity must be greater than zero");
        if (received == null) received = LocalDate.now();
        if (received.isAfter(LocalDate.now())) throw new BusinessException("Received date cannot be in the future");
        if (expiry == null) throw new BusinessException("Expiry date is required");
        if (mfg != null && mfg.isAfter(received)) throw new BusinessException("Manufacturing date cannot be after the received date");
        if (mfg != null && !expiry.isAfter(mfg)) throw new BusinessException("Expiry date must be after the manufacturing date");
        if (!expiry.isAfter(received)) throw new BusinessException("Batch " + batchNumber + " is already expired on the received date. Expired stock cannot be received into sellable inventory.");
        if (location != null && !location.isActive()) throw new BusinessException("Storage location " + location.getName() + " is inactive");
        if (unitCost == null) unitCost = product.getPurchasePrice();
        if (unitCost.signum() < 0) throw new BusinessException("Purchase price cannot be negative");
        String bn = batchNumber.trim().toUpperCase();

        Optional<Batch> existing = location == null ? Optional.empty()
                : batches.findByProduct_IdAndBatchNumberIgnoreCaseAndLocation_Id(product.getId(), bn, location.getId());
        Batch b;
        if (existing.isPresent()) {
            b = existing.get();
            if (!b.getExpiryDate().equals(expiry) || b.getUnitCost().compareTo(unitCost) != 0)
                throw new BusinessException("Batch " + bn + " already exists in " + location.getName() + " with a different expiry date or price. Use a different batch number.");
            b.setReceivedQuantity(b.getReceivedQuantity() + qty);
        } else {
            if (location == null && batches.existsByProduct_IdAndBatchNumberIgnoreCase(product.getId(), bn))
                throw new BusinessException("Batch number " + bn + " already exists for " + product.getName() + ". Select its storage location or use a new batch number.");
            b = new Batch();
            b.setProduct(product);
            b.setBatchNumber(bn);
            b.setSupplier(supplier);
            b.setManufacturingDate(mfg);
            b.setReceivedDate(received);
            b.setExpiryDate(expiry);
            b.setReceivedQuantity(qty);
            b.setAvailableQuantity(0);
            b.setUnitCost(unitCost.setScale(2, RoundingMode.HALF_UP));
            b.setLocation(location);
            b.setInvoiceReference(invoiceRef);
            b.setRemarks(remarks);
            b.setStatus(BatchStatus.DEPLETED);
            b.setDemo(product.isDemo());
            b = batches.save(b);
        }
        applyChange(b, MovementType.STOCK_IN, qty, reason, refType, refId, null);
        return b;
    }

    /** Single stock-in from the Stock Operations screen. With a supplier it is recorded as a one-line purchase. */
    @Transactional
    public BatchDto stockIn(StockInRequest r, PurchaseService purchaseService) {
        UserPrincipal me = SecurityUtils.current();
        Product p = catalog.product(r.productId());
        BigDecimal cost = r.unitCost();
        if (!me.isOwner() || cost == null) cost = p.getPurchasePrice(); // staff cannot change prices
        StorageLocation loc = r.locationId() == null ? null : catalog.location(r.locationId());
        Batch b;
        if (r.supplierId() != null) {
            Supplier s = catalog.supplier(r.supplierId());
            b = purchaseService.createSingle(s, p, r.batchNumber(), r.quantity(), cost, r.manufacturingDate(), r.receivedDate(), r.expiryDate(), loc, r.invoiceReference(), r.remarks());
        } else {
            b = receive(p, r.batchNumber(), null, r.manufacturingDate(), r.receivedDate(), r.expiryDate(), r.quantity(), cost, loc,
                    r.invoiceReference(), r.remarks(), "OPENING", null, "Opening / direct stock-in" + (r.remarks() == null ? "" : ": " + r.remarks()));
            activity.log("STOCK_IN", "Stock Operations", "Received " + r.quantity() + " " + p.getUnit().getAbbreviation() + " of " + p.getName() + " batch " + b.getBatchNumber());
        }
        notifications.checkProduct(p.getId());
        return risk.toDto(b, me.isOwner() || me.isAdmin());
    }

    // =====================================================================================
    // FEFO + supply (stock out)
    // =====================================================================================

    public FefoResponse fefo(Long productId, int qty) {
        Product p = catalog.product(productId);
        List<Batch> list = batches.findSellable(productId, LocalDate.now());
        long available = list.stream().mapToLong(Batch::getAvailableQuantity).sum();
        List<AllocationDto> alloc = new ArrayList<>();
        int remaining = qty;
        for (Batch b : list) {
            if (remaining <= 0) break;
            int take = Math.min(remaining, b.getAvailableQuantity());
            alloc.add(new AllocationDto(b.getId(), b.getBatchNumber(), b.getExpiryDate(), risk.daysToExpiry(b), b.getAvailableQuantity(), take,
                    b.getLocation() == null ? "Unassigned" : b.getLocation().getName()));
            remaining -= take;
        }
        boolean ok = remaining <= 0 && qty > 0;
        String msg = ok ? "Recommended by FEFO (earliest expiry first)."
                : "Insufficient sellable stock: requested " + qty + ", available " + available + " " + p.getUnit().getAbbreviation()
                  + ". Expired, blocked and depleted batches are excluded.";
        return new FefoResponse(p.getId(), p.getName(), p.getUnit().getAbbreviation(), qty, available, ok, msg, alloc);
    }

    /** All sellable batches for manual selection */
    public List<BatchDto> sellableBatches(Long productId) {
        boolean cost = SecurityUtils.current().isOwner();
        return batches.findSellable(productId, LocalDate.now()).stream().map(b -> risk.toDto(b, cost)).toList();
    }

    @Transactional
    public Supply createSupply(SupplyRequest r) {
        UserPrincipal me = SecurityUtils.current();
        Customer c = catalog.customer(r.customerId());
        if (!c.isActive()) throw new BusinessException("Customer " + c.getBusinessName() + " is inactive");
        if (r.supplyDate().isAfter(LocalDate.now())) throw new BusinessException("Supply date cannot be in the future");

        Supply s = new Supply();
        s.setCustomer(c);
        s.setSupplyDate(r.supplyDate());
        s.setReference(r.reference());
        s.setRemarks(r.remarks());
        s.setCreatedBy(userService.currentUser());
        s.setDemo(c.isDemo());
        s = supplies.save(s);

        BigDecimal total = BigDecimal.ZERO, cost = BigDecimal.ZERO;
        boolean manual = false;
        StringBuilder summary = new StringBuilder();
        for (SupplyItemRequest it : r.items()) {
            Product p = catalog.product(it.productId());
            if (!p.isActive()) throw new BusinessException(p.getName() + " is inactive and cannot be supplied");
            BigDecimal price = (me.isOwner() && it.sellingPrice() != null) ? it.sellingPrice() : p.getSellingPrice();

            List<Allocation> allocs;
            if (it.allocations() != null && !it.allocations().isEmpty()) {
                if (!me.has(Perms.MANUAL_BATCH_SELECT)) throw new ForbiddenException("You are not allowed to select batches manually. Use the FEFO recommendation.");
                int sum = it.allocations().stream().mapToInt(Allocation::quantity).sum();
                if (sum != it.quantity()) throw new BusinessException("Batch quantities for " + p.getName() + " add up to " + sum + " but " + it.quantity() + " were requested");
                allocs = it.allocations();
                manual = true;
            } else {
                FefoResponse f = fefo(p.getId(), it.quantity());
                if (!f.sufficient()) throw new BusinessException(p.getName() + ": " + f.message());
                allocs = f.allocations().stream().map(a -> new Allocation(a.batchId(), a.allocate())).toList();
            }
            for (Allocation a : allocs) {
                Batch b = batch(a.batchId());
                if (!b.getProduct().getId().equals(p.getId())) throw new BusinessException("Batch " + b.getBatchNumber() + " does not belong to " + p.getName());
                if (!b.getExpiryDate().isAfter(LocalDate.now())) throw new BusinessException("Batch " + b.getBatchNumber() + " is expired or expires today and cannot be supplied");
                if (b.getStatus() != BatchStatus.ACTIVE) throw new BusinessException("Batch " + b.getBatchNumber() + " is " + b.getStatus() + " and cannot be supplied");
                if (a.quantity() > b.getAvailableQuantity()) throw new BusinessException("Batch " + b.getBatchNumber() + " has only " + b.getAvailableQuantity() + " available");

                SupplyItem si = new SupplyItem();
                si.setSupply(s);
                si.setProduct(p);
                si.setBatch(b);
                si.setQuantity(a.quantity());
                si.setSellingPrice(price);
                si.setUnitCost(b.getUnitCost());
                si.setLineTotal(price.multiply(BigDecimal.valueOf(a.quantity())));
                s.getItems().add(si);
                applyChange(b, MovementType.STOCK_OUT, -a.quantity(), "Supply to " + c.getBusinessName() + (manual ? " (manual batch selection)" : " (FEFO)"), "SUPPLY", s.getId(), null);
                total = total.add(si.getLineTotal());
                cost = cost.add(b.getUnitCost().multiply(BigDecimal.valueOf(a.quantity())));
            }
            summary.append(p.getName()).append(" x").append(it.quantity()).append("; ");
            notifications.checkProduct(p.getId());
        }
        s.setTotalAmount(total);
        s.setTotalCost(cost);
        s.setManualAllocation(manual);
        s = supplies.save(s);
        activity.log("STOCK_OUT", "Stock Operations", "Supply #" + s.getId() + " to " + c.getBusinessName() + ": " + summary + "value Rs " + total + (manual ? " [manual batches]" : " [FEFO]"));
        return s;
    }

    @Transactional
    public Supply cancelSupply(Long id, String reason) {
        Supply s = supplies.findById(id).orElseThrow(() -> NotFoundException.of("Supply", id));
        if (s.getStatus() == Enums.TxnStatus.CANCELLED) throw new BusinessException("This supply is already cancelled");
        boolean hasReturns = s.getItems().stream().anyMatch(i -> returns.sumReturnedForSupplyItem(i.getId()) > 0);
        if (hasReturns) throw new BusinessException("Returns are recorded against this supply. Cancel is not possible; record a return instead.");
        for (SupplyItem i : s.getItems()) {
            applyChange(i.getBatch(), MovementType.SUPPLY_CANCELLED, i.getQuantity(), "Supply #" + s.getId() + " cancelled: " + reason, "SUPPLY", s.getId(), null);
        }
        s.setStatus(Enums.TxnStatus.CANCELLED);
        s.setRemarks((s.getRemarks() == null ? "" : s.getRemarks() + " | ") + "Cancelled: " + reason);
        activity.log("SUPPLY_CANCELLED", "Stock Operations", "Cancelled supply #" + s.getId() + " (" + reason + "), stock restored");
        return s;
    }

    public List<Supply> listSupplies(LocalDate from, LocalDate to) {
        if (from != null && to != null) return supplies.findBySupplyDateBetweenOrderBySupplyDateDesc(from, to);
        return supplies.findAllByOrderBySupplyDateDescIdDesc();
    }

    public Supply supply(Long id) { return supplies.findById(id).orElseThrow(() -> NotFoundException.of("Supply", id)); }

    // =====================================================================================
    // Adjustments, reversals, transfers, batch maintenance
    // =====================================================================================

    @Transactional
    public StockMovement adjust(AdjustmentRequest r) {
        if (r.change() == 0) throw new BusinessException("Quantity change cannot be zero");
        Batch b = batch(r.batchId());
        StockMovement m = applyChange(b, MovementType.ADJUSTMENT, r.change(), r.reason(), "ADJUSTMENT", null, null);
        activity.log("STOCK_ADJUSTED", "Stock Operations", "Batch " + b.getBatchNumber() + " (" + b.getProduct().getName() + ") " + (r.change() > 0 ? "+" : "") + r.change() + ": " + r.reason());
        notifications.checkProduct(b.getProduct().getId());
        return m;
    }

    /** Corrections never edit history: they add an opposite REVERSAL movement linked to the original. */
    @Transactional
    public StockMovement reverse(Long movementId, String reason) {
        StockMovement orig = movements.findById(movementId).orElseThrow(() -> NotFoundException.of("Movement", movementId));
        if (orig.getMovementType() != MovementType.ADJUSTMENT && orig.getMovementType() != MovementType.AUDIT_CORRECTION)
            throw new BusinessException("Only adjustments and audit corrections can be reversed here. Supplies are cancelled from the supply record, wastage and returns from their own screens.");
        if (orig.getReversalOf() != null) throw new BusinessException("A reversal cannot itself be reversed");
        if (movements.existsByReversalOf(movementId)) throw new BusinessException("This movement has already been reversed");
        StockMovement m = applyChange(orig.getBatch(), MovementType.REVERSAL, -orig.getChangeQuantity(), "Reversal of movement #" + orig.getId() + ": " + reason, "MOVEMENT", orig.getId(), orig.getId());
        activity.log("MOVEMENT_REVERSED", "Stock Operations", "Reversed movement #" + orig.getId() + " (" + reason + ")");
        return m;
    }

    @Transactional
    public StockTransfer transfer(TransferRequest r) {
        Batch src = batch(r.batchId());
        StorageLocation to = catalog.location(r.toLocationId());
        if (!to.isActive()) throw new BusinessException("Destination " + to.getName() + " is inactive");
        if (src.getLocation() != null && src.getLocation().getId().equals(to.getId())) throw new BusinessException("The batch is already in " + to.getName());
        if (r.quantity() > src.getAvailableQuantity()) throw new BusinessException("Only " + src.getAvailableQuantity() + " available in batch " + src.getBatchNumber());
        StorageLocation from = src.getLocation();
        String fromName = from == null ? "Unassigned" : from.getName();

        StockTransfer t = new StockTransfer();
        t.setSourceBatch(src);
        t.setFromLocation(from);
        t.setToLocation(to);
        t.setQuantity(r.quantity());
        t.setTransferDate(r.transferDate() == null ? LocalDate.now() : r.transferDate());
        t.setRemarks(r.remarks());
        t.setUser(userService.currentUser());
        t.setDemo(src.isDemo());
        t = transfers.save(t);

        Optional<Batch> existingTarget = batches.findByProduct_IdAndBatchNumberIgnoreCaseAndLocation_Id(src.getProduct().getId(), src.getBatchNumber(), to.getId());
        String reason = "Transfer " + fromName + " → " + to.getName() + (r.remarks() == null ? "" : ": " + r.remarks());
        if (existingTarget.isEmpty() && r.quantity().equals(src.getAvailableQuantity())) {
            // whole batch moves: location changes, quantity unchanged
            src.setLocation(to);
            batches.save(src);
            applyChange(src, MovementType.TRANSFER_IN, 0, reason + " (whole batch moved)", "TRANSFER", t.getId(), null);
            t.setTargetBatch(src);
        } else {
            Batch target = existingTarget.orElseGet(() -> {
                Batch nb = new Batch();
                nb.setProduct(src.getProduct());
                nb.setBatchNumber(src.getBatchNumber());
                nb.setSupplier(src.getSupplier());
                nb.setManufacturingDate(src.getManufacturingDate());
                nb.setReceivedDate(src.getReceivedDate());
                nb.setExpiryDate(src.getExpiryDate());
                nb.setReceivedQuantity(0);
                nb.setAvailableQuantity(0);
                nb.setUnitCost(src.getUnitCost());
                nb.setLocation(to);
                nb.setInvoiceReference(src.getInvoiceReference());
                nb.setStatus(BatchStatus.DEPLETED);
                nb.setParentBatchId(src.getId());
                nb.setDemo(src.isDemo());
                return batches.save(nb);
            });
            if (target.getStatus() == BatchStatus.BLOCKED || target.getStatus() == BatchStatus.QUARANTINE)
                throw new BusinessException("The matching batch in " + to.getName() + " is " + target.getStatus());
            applyChange(src, MovementType.TRANSFER_OUT, -r.quantity(), reason, "TRANSFER", t.getId(), null);
            applyChange(target, MovementType.TRANSFER_IN, r.quantity(), reason, "TRANSFER", t.getId(), null);
            t.setTargetBatch(target);
        }
        activity.log("STOCK_TRANSFER", "Storage", r.quantity() + " of " + src.getProduct().getName() + " batch " + src.getBatchNumber() + " moved " + fromName + " → " + to.getName());
        return transfers.save(t);
    }

    public List<StockTransfer> listTransfers() { return transfers.findAllByOrderByCreatedAtDesc(); }

    @Transactional
    public BatchDto assignLocation(Long batchId, Long locationId) {
        Batch b = batch(batchId);
        StorageLocation l = catalog.location(locationId);
        if (b.getLocation() == null) {
            if (!l.isActive()) throw new BusinessException("Location " + l.getName() + " is inactive");
            b.setLocation(l);
            batches.save(b);
            activity.log("BATCH_LOCATION_ASSIGNED", "Storage", "Batch " + b.getBatchNumber() + " (" + b.getProduct().getName() + ") assigned to " + l.getName());
        } else if (!b.getLocation().getId().equals(locationId)) {
            if (b.getAvailableQuantity() == 0) {
                b.setLocation(l);
                batches.save(b);
            } else {
                transfer(new TransferRequest(batchId, locationId, b.getAvailableQuantity(), LocalDate.now(), "Re-assigned location"));
                b = batch(batchId);
            }
        }
        return risk.toDto(b, true);
    }

    @Transactional
    public BatchDto updateBatch(Long id, BatchUpdateRequest r) {
        Batch b = batch(id);
        String bn = r.batchNumber().trim().toUpperCase();
        if (!bn.equalsIgnoreCase(b.getBatchNumber()) && b.getLocation() != null
                && batches.findByProduct_IdAndBatchNumberIgnoreCaseAndLocation_Id(b.getProduct().getId(), bn, b.getLocation().getId()).isPresent())
            throw new BusinessException("Batch number " + bn + " already exists in this location");
        if (r.manufacturingDate() != null && !r.expiryDate().isAfter(r.manufacturingDate())) throw new BusinessException("Expiry date must be after the manufacturing date");
        String before = b.getBatchNumber() + " exp " + b.getExpiryDate() + " cost " + b.getUnitCost() + " " + b.getStatus();
        b.setBatchNumber(bn);
        b.setManufacturingDate(r.manufacturingDate());
        b.setExpiryDate(r.expiryDate());
        b.setUnitCost(r.unitCost());
        b.setSupplier(r.supplierId() == null ? null : catalog.supplier(r.supplierId()));
        b.setRemarks(r.remarks());
        if (r.status() != null && !r.status().isBlank()) {
            BatchStatus st = BatchStatus.valueOf(r.status().toUpperCase());
            if (st == BatchStatus.DEPLETED && b.getAvailableQuantity() > 0) throw new BusinessException("A batch with stock cannot be marked depleted");
            if (st == BatchStatus.ACTIVE && b.getAvailableQuantity() == 0) st = BatchStatus.DEPLETED;
            b.setStatus(st);
        }
        batches.save(b);
        activity.log("BATCH_UPDATED", "Batches", before + " -> " + b.getBatchNumber() + " exp " + b.getExpiryDate() + " cost " + b.getUnitCost() + " " + b.getStatus());
        notifications.checkProduct(b.getProduct().getId());
        return risk.toDto(b, true);
    }

    // =====================================================================================
    // Read models
    // =====================================================================================

    public List<BatchDto> listBatches(Long productId, Long locationId, boolean includeEmpty) {
        boolean cost = showCost();
        List<Batch> list = productId != null ? batches.findByProduct_IdOrderByExpiryDateAsc(productId)
                : locationId != null ? batches.findByLocation_IdOrderByExpiryDateAsc(locationId)
                : includeEmpty ? batches.findAllByOrderByExpiryDateAsc() : batches.findByAvailableQuantityGreaterThanOrderByExpiryDateAsc(0);
        return list.stream().filter(b -> includeEmpty || b.getAvailableQuantity() > 0)
                .filter(b -> locationId == null || (b.getLocation() != null && b.getLocation().getId().equals(locationId)))
                .map(b -> risk.toDto(b, cost)).toList();
    }

    public BatchDto batchDto(Long id) { return risk.toDto(batch(id), showCost()); }

    public List<StockMovement> batchHistory(Long id) { return movements.findByBatch_IdOrderByCreatedAtAsc(id); }

    public List<ProductStockDto> productStock(boolean includeInactive) {
        boolean cost = showCost();
        LocalDate today = LocalDate.now();
        Map<Long, List<Batch>> byProduct = batches.findByAvailableQuantityGreaterThanOrderByExpiryDateAsc(0).stream()
                .collect(Collectors.groupingBy(b -> b.getProduct().getId()));
        List<ProductStockDto> out = new ArrayList<>();
        for (Product p : products.findAllByOrderByNameAsc()) {
            if (!includeInactive && !p.isActive()) continue;
            out.add(toStockDto(p, byProduct.getOrDefault(p.getId(), List.of()), today, cost));
        }
        return out;
    }

    public ProductStockDto productStockOne(Long productId) {
        Product p = catalog.product(productId);
        List<Batch> list = batches.findByProduct_IdOrderByExpiryDateAsc(productId).stream().filter(b -> b.getAvailableQuantity() > 0).toList();
        return toStockDto(p, list, LocalDate.now(), showCost());
    }

    private ProductStockDto toStockDto(Product p, List<Batch> list, LocalDate today, boolean cost) {
        long sellable = 0, expired = 0, blocked = 0, total = 0;
        BigDecimal value = BigDecimal.ZERO;
        LocalDate nearest = null;
        for (Batch b : list) {
            int q = b.getAvailableQuantity();
            total += q;
            if (b.getStatus() == BatchStatus.BLOCKED || b.getStatus() == BatchStatus.QUARANTINE) blocked += q;
            else if (!b.getExpiryDate().isAfter(today)) expired += q;
            else {
                sellable += q;
                value = value.add(b.getUnitCost().multiply(BigDecimal.valueOf(q)));
                if (nearest == null || b.getExpiryDate().isBefore(nearest)) nearest = b.getExpiryDate();
            }
        }
        String status = sellable == 0 ? "OUT_OF_STOCK" : sellable < p.getMinStock() ? "LOW_STOCK" : "IN_STOCK";
        return new ProductStockDto(p.getId(), p.getCode(), p.getName(), p.getCategory().getId(), p.getCategory().getName(), p.getCategory().getImageKey(),
                p.getBrand(), p.getUnit().getAbbreviation(), p.getMinStock(), sellable, expired, blocked, total, list.size(), nearest,
                cost ? value.setScale(2, RoundingMode.HALF_UP) : null, status, p.getImageUrl(), p.isActive());
    }

    public List<ProductStockDto> lowStock() {
        return productStock(false).stream().filter(s -> !s.status().equals("IN_STOCK")).toList();
    }

    public List<Map<String, Object>> locationStock() {
        List<Map<String, Object>> out = new ArrayList<>();
        boolean cost = showCost();
        Map<Long, List<Batch>> byLoc = batches.findByAvailableQuantityGreaterThanOrderByExpiryDateAsc(0).stream()
                .collect(Collectors.groupingBy(b -> b.getLocation() == null ? -1L : b.getLocation().getId()));
        for (StorageLocation l : catalog.listLocations()) out.add(locSummary(l.getId(), l.getName(), l, byLoc.getOrDefault(l.getId(), List.of()), cost));
        if (byLoc.containsKey(-1L)) out.add(locSummary(null, "Unassigned", null, byLoc.get(-1L), cost));
        return out;
    }

    private Map<String, Object> locSummary(Long id, String name, StorageLocation l, List<Batch> list, boolean cost) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("locationId", id);
        m.put("name", name);
        m.put("type", l == null ? null : l.getType());
        m.put("description", l == null ? "Batches without a storage location" : l.getDescription());
        m.put("active", l == null || l.isActive());
        m.put("capacity", l == null ? null : l.getCapacity());
        m.put("minTemp", l == null ? null : l.getMinTemp());
        m.put("maxTemp", l == null ? null : l.getMaxTemp());
        m.put("batchCount", list.size());
        m.put("totalQuantity", list.stream().mapToInt(Batch::getAvailableQuantity).sum());
        if (cost) m.put("stockValue", list.stream().map(risk::exposure).reduce(BigDecimal.ZERO, BigDecimal::add));
        Map<String, Integer> perProduct = new TreeMap<>();
        list.forEach(b -> perProduct.merge(b.getProduct().getName(), b.getAvailableQuantity(), Integer::sum));
        m.put("products", perProduct.entrySet().stream().map(e -> Map.of("product", e.getKey(), "quantity", e.getValue())).toList());
        return m;
    }

    public List<StockMovement> listMovements(LocalDate from, LocalDate to) {
        UserPrincipal me = SecurityUtils.current();
        List<StockMovement> list = (from != null && to != null)
                ? movements.findByCreatedAtBetweenOrderByCreatedAtDesc(from.atStartOfDay(), to.plusDays(1).atStartOfDay())
                : movements.findTop500ByOrderByCreatedAtDesc();
        return list;
    }

    private boolean showCost() {
        UserPrincipal me = SecurityUtils.current();
        return me != null && (me.isOwner() || me.isAdmin());
    }

}
