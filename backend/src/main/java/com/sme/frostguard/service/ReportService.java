package com.sme.frostguard.service;

import com.sme.frostguard.dto.StockDtos.BatchDto;
import com.sme.frostguard.dto.StockDtos.ProductStockDto;
import com.sme.frostguard.exception.BusinessException;
import com.sme.frostguard.exception.ForbiddenException;
import com.sme.frostguard.model.*;
import com.sme.frostguard.model.Enums.MovementType;
import com.sme.frostguard.repository.*;
import com.sme.frostguard.security.SecurityUtils;
import com.sme.frostguard.security.UserPrincipal;
import com.sme.frostguard.util.Perms;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

/** Builds the tabular data for the 16 reports. Exporters turn it into PDF / Excel. Role rules are applied here. */
@Service
@Transactional(readOnly = true)
public class ReportService {

    public record Filters(LocalDate from, LocalDate to, Long productId, Long categoryId, Long supplierId, Long customerId, Long locationId) {}

    public record ReportData(String key, String title, String businessName, LocalDateTime generatedAt, String generatedBy,
                             Map<String, String> filters, List<String> columns, List<List<Object>> rows, List<String> summary) {}

    public record ReportDef(String key, String title, String description, boolean ownerOnly, boolean dateRange) {}

    public static final List<ReportDef> DEFS = List.of(
            new ReportDef("products", "Product Report", "Complete product catalogue with prices and minimum stock", false, false),
            new ReportDef("current-stock", "Current Stock Report", "Sellable, expired and blocked quantity per product", false, false),
            new ReportDef("batches", "Batch-wise Stock Report", "Every batch with expiry, quantity, location and risk", false, false),
            new ReportDef("expiry", "Expiry Report", "Expired and soon-to-expire batches with risk reason", false, false),
            new ReportDef("low-stock", "Low Stock Report", "Products below their minimum stock level", false, false),
            new ReportDef("stock-in", "Stock-In Report", "All stock received in the period", false, true),
            new ReportDef("stock-out", "Stock-Out Report", "All customer supplies in the period", false, true),
            new ReportDef("purchases", "Purchase Report", "Purchases from suppliers with invoice values", true, true),
            new ReportDef("customer-supplies", "Customer-wise Supply Report", "Supply quantity, value and returns per customer", false, true),
            new ReportDef("supplier-purchases", "Supplier-wise Purchase Report", "Purchase quantity and value per supplier", true, true),
            new ReportDef("wastage", "Wastage and Loss Report", "Wastage records with reason and estimated loss", false, true),
            new ReportDef("movements", "Stock Movement Report", "Every stock quantity change with user and reason", false, true),
            new ReportDef("storage", "Storage Location Report", "Stock held in each freezer / storage location", false, false),
            new ReportDef("supply-analytics", "Supply Analytics Report", "Most supplied products, quantity and value", true, true),
            new ReportDef("profit-loss", "Profit and Loss Report", "Operational estimate of revenue, COGS, profit and losses", true, true),
            new ReportDef("user-activity", "User Activity Report", "Who did what and when", true, true));

    private static final DateTimeFormatter DT = DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm");
    private static final DateTimeFormatter D = DateTimeFormatter.ofPattern("dd-MM-yyyy");

    private final InventoryService inventory;
    private final AnalyticsService analytics;
    private final CatalogService catalog;
    private final SettingsService settings;
    private final RiskService risk;
    private final StockMovementRepository movements;
    private final SupplyItemRepository supplyItems;
    private final PurchaseRepository purchases;
    private final WastageRepository wastage;
    private final StockReturnRepository returns;
    private final UserActivityLogRepository activityLogs;
    private final ActivityService activity;

    public ReportService(InventoryService inventory, AnalyticsService analytics, CatalogService catalog, SettingsService settings, RiskService risk,
                         StockMovementRepository movements, SupplyItemRepository supplyItems, PurchaseRepository purchases, WastageRepository wastage,
                         StockReturnRepository returns, UserActivityLogRepository activityLogs, ActivityService activity) {
        this.inventory = inventory; this.analytics = analytics; this.catalog = catalog; this.settings = settings; this.risk = risk;
        this.movements = movements; this.supplyItems = supplyItems; this.purchases = purchases; this.wastage = wastage;
        this.returns = returns; this.activityLogs = activityLogs; this.activity = activity;
    }

    public List<ReportDef> available() {
        UserPrincipal me = SecurityUtils.current();
        if (me.isOwner() || me.isAdmin()) return DEFS;
        if (!me.has(Perms.REPORT_VIEW)) return List.of();
        return DEFS.stream().filter(d -> !d.ownerOnly()).toList();
    }

    @Transactional
    public ReportData build(String key, Filters f0) {
        ReportDef def = DEFS.stream().filter(d -> d.key().equals(key)).findFirst().orElseThrow(() -> new BusinessException("Unknown report: " + key));
        UserPrincipal me = SecurityUtils.current();
        if (def.ownerOnly() && !(me.isOwner() || me.isAdmin())) throw new ForbiddenException("This report is available to the Owner only");
        if (me.isStaff() && !me.has(Perms.REPORT_VIEW)) throw new ForbiddenException("You do not have permission to download reports");
        boolean cost = !me.isStaff();

        LocalDate to = f0.to() == null ? LocalDate.now() : f0.to();
        LocalDate from = f0.from() == null ? to.withDayOfMonth(1) : f0.from();
        if (from.isAfter(to)) throw new BusinessException("'From' date must be before 'To' date");
        Filters f = new Filters(from, to, f0.productId(), f0.categoryId(), f0.supplierId(), f0.customerId(), f0.locationId());

        Map<String, String> fl = new LinkedHashMap<>();
        if (def.dateRange()) fl.put("Period", D.format(from) + " to " + D.format(to));
        if (f.productId() != null) fl.put("Product", catalog.product(f.productId()).getName());
        if (f.categoryId() != null) fl.put("Category", catalog.category(f.categoryId()).getName());
        if (f.supplierId() != null) fl.put("Supplier", catalog.supplier(f.supplierId()).getName());
        if (f.customerId() != null) fl.put("Customer", catalog.customer(f.customerId()).getBusinessName());
        if (f.locationId() != null) fl.put("Location", catalog.location(f.locationId()).getName());
        if (fl.isEmpty()) fl.put("Filters", "None (all records)");

        List<String> cols = new ArrayList<>();
        List<List<Object>> rows = new ArrayList<>();
        List<String> summary = new ArrayList<>();

        switch (key) {
            case "products" -> {
                cols.addAll(cost ? List.of("Code", "Product", "Category", "Brand", "Unit", "Purchase Price", "Selling Price", "Min Stock", "Status")
                        : List.of("Code", "Product", "Category", "Brand", "Unit", "Selling Price", "Min Stock", "Status"));
                catalog.listProducts().stream().filter(p -> matchProduct(p, f)).forEach(p -> {
                    List<Object> r = new ArrayList<>(List.of(p.getCode(), p.getName(), p.getCategory().getName(), s(p.getBrand()), p.getUnit().getName()));
                    if (cost) r.add(p.getPurchasePrice());
                    r.add(p.getSellingPrice()); r.add(p.getMinStock()); r.add(p.isActive() ? "Active" : "Inactive");
                    rows.add(r);
                });
                summary.add("Products listed: " + rows.size());
            }
            case "current-stock" -> {
                cols.addAll(List.of("Code", "Product", "Category", "Unit", "Sellable", "Expired", "Blocked", "Min Stock", "Status", "Nearest Expiry"));
                if (cost) cols.add("Stock Value");
                BigDecimal total = BigDecimal.ZERO;
                for (ProductStockDto s : inventory.productStock(false)) {
                    if (f.productId() != null && !f.productId().equals(s.productId())) continue;
                    if (f.categoryId() != null && !f.categoryId().equals(s.categoryId())) continue;
                    List<Object> r = new ArrayList<>(List.of(s.code(), s.name(), s.category(), s.unit(), s.sellableQuantity(), s.expiredQuantity(), s.blockedQuantity(),
                            s.minStock(), pretty(s.status()), s.nearestExpiry() == null ? "-" : D.format(s.nearestExpiry())));
                    if (cost) { r.add(s.stockValue()); total = total.add(s.stockValue()); }
                    rows.add(r);
                }
                if (cost) summary.add("Sellable inventory value: Rs " + total);
            }
            case "batches", "expiry" -> {
                boolean exp = key.equals("expiry");
                int soon = settings.getInt("expiry.soonDays", 30);
                cols.addAll(exp ? List.of("Product", "Batch", "Expiry Date", "Days Left", "State", "Quantity", "Location", "Risk", "Reason")
                        : new ArrayList<>(List.of("Product", "Batch", "Supplier", "Received", "Expiry", "Days Left", "Received Qty", "Available", "Location", "Status", "Risk")));
                if (cost && !exp) cols.add("Unit Cost");
                for (BatchDto b : inventory.listBatches(null, f.locationId(), !exp)) {
                    if (f.productId() != null && !f.productId().equals(b.productId())) continue;
                    if (f.supplierId() != null && !f.supplierId().equals(b.supplierId())) continue;
                    if (f.categoryId() != null && !catalog.product(b.productId()).getCategory().getId().equals(f.categoryId())) continue;
                    if (exp) {
                        if (b.availableQuantity() <= 0 || b.daysToExpiry() > soon) continue;
                        rows.add(List.of(b.productName(), b.batchNumber(), D.format(b.expiryDate()), b.daysToExpiry(), pretty(b.expiryState()), b.availableQuantity() + " " + b.unit(),
                                s(b.locationName()), b.risk(), b.riskReason()));
                    } else {
                        List<Object> r = new ArrayList<>(List.of(b.productName(), b.batchNumber(), s(b.supplierName()), D.format(b.receivedDate()), D.format(b.expiryDate()),
                                b.daysToExpiry(), b.receivedQuantity(), b.availableQuantity(), s(b.locationName()), b.status(), b.risk()));
                        if (cost) r.add(b.unitCost());
                        rows.add(r);
                    }
                }
                summary.add((exp ? "Batches expired or expiring within " + soon + " days: " : "Batches: ") + rows.size());
            }
            case "low-stock" -> {
                cols.addAll(List.of("Code", "Product", "Category", "Available (sellable)", "Minimum", "Shortfall", "Status"));
                for (ProductStockDto s : inventory.lowStock()) {
                    if (f.categoryId() != null && !f.categoryId().equals(s.categoryId())) continue;
                    rows.add(List.of(s.code(), s.name(), s.category(), s.sellableQuantity() + " " + s.unit(), s.minStock(), Math.max(0, s.minStock() - s.sellableQuantity()), pretty(s.status())));
                }
                summary.add("Products below minimum: " + rows.size());
            }
            case "stock-in", "movements" -> {
                boolean in = key.equals("stock-in");
                cols.addAll(in ? List.of("Date / Time", "Product", "Batch", "Quantity", "Location", "Reference", "Recorded By", "Remarks")
                        : List.of("Date / Time", "Product", "Batch", "Type", "Previous", "Change", "Resulting", "User", "Reason"));
                long totalQty = 0;
                for (StockMovement m : movements.findByCreatedAtBetweenOrderByCreatedAtDesc(from.atStartOfDay(), to.plusDays(1).atStartOfDay())) {
                    if (in && m.getMovementType() != MovementType.STOCK_IN) continue;
                    if (!matchProduct(m.getProduct(), f)) continue;
                    if (f.supplierId() != null && (m.getBatch().getSupplier() == null || !m.getBatch().getSupplier().getId().equals(f.supplierId()))) continue;
                    if (f.locationId() != null && (m.getBatch().getLocation() == null || !m.getBatch().getLocation().getId().equals(f.locationId()))) continue;
                    String user = m.getUser() == null ? "system" : m.getUser().getFullName();
                    if (in) {
                        rows.add(List.of(DT.format(m.getCreatedAt()), m.getProduct().getName(), m.getBatch().getBatchNumber(), m.getChangeQuantity(),
                                m.getBatch().getLocation() == null ? "-" : m.getBatch().getLocation().getName(), s(m.getReferenceType()) + (m.getReferenceId() == null ? "" : " #" + m.getReferenceId()), user, s(m.getReason())));
                        totalQty += m.getChangeQuantity();
                    } else {
                        rows.add(List.of(DT.format(m.getCreatedAt()), m.getProduct().getName(), m.getBatch().getBatchNumber(), pretty(m.getMovementType().name()),
                                m.getPreviousQuantity(), m.getChangeQuantity(), m.getResultingQuantity(), user, s(m.getReason())));
                    }
                }
                summary.add(in ? "Total received: " + totalQty + " units in " + rows.size() + " receipts" : "Movements: " + rows.size());
            }
            case "stock-out" -> {
                cols.addAll(List.of("Date", "Supply #", "Customer", "Product", "Batch", "Quantity", "Selling Price", "Value", "Reference"));
                BigDecimal total = BigDecimal.ZERO; long q = 0;
                for (SupplyItem i : supplyItems.findCompletedBetween(from, to)) {
                    if (!matchProduct(i.getProduct(), f)) continue;
                    if (f.customerId() != null && !i.getSupply().getCustomer().getId().equals(f.customerId())) continue;
                    rows.add(List.of(D.format(i.getSupply().getSupplyDate()), i.getSupply().getId(), i.getSupply().getCustomer().getBusinessName(), i.getProduct().getName(),
                            i.getBatch().getBatchNumber(), i.getQuantity(), i.getSellingPrice(), i.getLineTotal(), s(i.getSupply().getReference())));
                    total = total.add(i.getLineTotal()); q += i.getQuantity();
                }
                rows.sort(Comparator.comparing(r -> String.valueOf(r.get(1))));
                summary.add("Total supplied: " + q + " units, value Rs " + total);
            }
            case "purchases" -> {
                cols.addAll(List.of("Date", "Purchase #", "Supplier", "Invoice", "Items", "Quantity", "Total Value", "Status"));
                BigDecimal total = BigDecimal.ZERO;
                for (Purchase p : purchases.findByPurchaseDateBetweenOrderByPurchaseDateDesc(from, to)) {
                    if (f.supplierId() != null && !p.getSupplier().getId().equals(f.supplierId())) continue;
                    if (f.productId() != null && p.getItems().stream().noneMatch(i -> i.getProduct().getId().equals(f.productId()))) continue;
                    rows.add(List.of(D.format(p.getPurchaseDate()), p.getId(), p.getSupplier().getName(), s(p.getInvoiceNumber()),
                            p.getItems().stream().map(i -> i.getProduct().getName() + " x" + i.getQuantity()).collect(Collectors.joining(", ")),
                            p.getItems().stream().mapToInt(PurchaseItem::getQuantity).sum(), p.getTotalAmount(), p.getStatus().name()));
                    if (p.getStatus() == Enums.TxnStatus.COMPLETED) total = total.add(p.getTotalAmount());
                }
                summary.add("Total purchases (completed): Rs " + total);
            }
            case "customer-supplies" -> {
                cols.addAll(List.of("Customer", "Type", "Supplies", "Quantity Supplied", "Supply Value", "Returned Qty", "Last Supply"));
                Map<Long, Object[]> agg = new LinkedHashMap<>();
                for (SupplyItem i : supplyItems.findCompletedBetween(from, to)) {
                    if (!matchProduct(i.getProduct(), f)) continue;
                    Customer c = i.getSupply().getCustomer();
                    if (f.customerId() != null && !c.getId().equals(f.customerId())) continue;
                    Object[] a = agg.computeIfAbsent(c.getId(), k -> new Object[]{c.getBusinessName(), s(c.getCustomerType()), new HashSet<Long>(), 0L, BigDecimal.ZERO, 0L, i.getSupply().getSupplyDate()});
                    ((Set<Long>) a[2]).add(i.getSupply().getId());
                    a[3] = (Long) a[3] + i.getQuantity();
                    a[4] = ((BigDecimal) a[4]).add(i.getLineTotal());
                    if (i.getSupply().getSupplyDate().isAfter((LocalDate) a[6])) a[6] = i.getSupply().getSupplyDate();
                }
                for (StockReturn r : returns.findByReturnDateBetween(from, to)) {
                    if (r.getCustomer() != null && agg.containsKey(r.getCustomer().getId()) && r.getStatus() != Enums.ReturnStatus.REJECTED)
                        agg.get(r.getCustomer().getId())[5] = (Long) agg.get(r.getCustomer().getId())[5] + r.getQuantity();
                }
                agg.values().stream().sorted((x, y) -> ((BigDecimal) y[4]).compareTo((BigDecimal) x[4]))
                        .forEach(a -> rows.add(List.of(a[0], a[1], ((Set<?>) a[2]).size(), a[3], a[4], a[5], D.format((LocalDate) a[6]))));
                summary.add("Customers supplied: " + rows.size());
            }
            case "supplier-purchases" -> {
                cols.addAll(List.of("Supplier", "Purchases", "Batches Received", "Quantity", "Purchase Value", "Last Delivery"));
                Map<Long, Object[]> agg = new LinkedHashMap<>();
                for (Purchase p : purchases.findByPurchaseDateBetweenOrderByPurchaseDateDesc(from, to)) {
                    if (p.getStatus() != Enums.TxnStatus.COMPLETED) continue;
                    if (f.supplierId() != null && !p.getSupplier().getId().equals(f.supplierId())) continue;
                    Object[] a = agg.computeIfAbsent(p.getSupplier().getId(), k -> new Object[]{p.getSupplier().getName(), 0L, 0L, 0L, BigDecimal.ZERO, p.getPurchaseDate()});
                    a[1] = (Long) a[1] + 1;
                    a[2] = (Long) a[2] + p.getItems().size();
                    a[3] = (Long) a[3] + p.getItems().stream().mapToInt(PurchaseItem::getQuantity).sum();
                    a[4] = ((BigDecimal) a[4]).add(p.getTotalAmount());
                    if (p.getPurchaseDate().isAfter((LocalDate) a[5])) a[5] = p.getPurchaseDate();
                }
                agg.values().forEach(a -> rows.add(List.of(a[0], a[1], a[2], a[3], a[4], D.format((LocalDate) a[5]))));
                summary.add("Suppliers: " + rows.size());
            }
            case "wastage" -> {
                cols.addAll(cost ? List.of("Date", "Product", "Batch", "Reason", "Quantity", "Unit Cost", "Estimated Loss", "Status", "Reported By", "Approved By")
                        : List.of("Date", "Product", "Batch", "Reason", "Quantity", "Status", "Reported By", "Approved By"));
                BigDecimal loss = BigDecimal.ZERO;
                for (Wastage w : wastage.findAllByOrderByWastageDateDescIdDesc()) {
                    if (w.getWastageDate().isBefore(from) || w.getWastageDate().isAfter(to) || !matchProduct(w.getProduct(), f)) continue;
                    if (me.isStaff() && (w.getReportedBy() == null || !w.getReportedBy().getId().equals(me.getId()))) continue;
                    List<Object> r = new ArrayList<>(List.of(D.format(w.getWastageDate()), w.getProduct().getName(), w.getBatch().getBatchNumber(), pretty(w.getReason().name()), w.getQuantity()));
                    if (cost) { r.add(w.getUnitCost()); r.add(w.getEstimatedLoss()); }
                    r.add(w.getStatus().name());
                    r.add(w.getReportedBy() == null ? "-" : w.getReportedBy().getFullName());
                    r.add(w.getApprovedBy() == null ? "-" : w.getApprovedBy().getFullName());
                    rows.add(r);
                    if (w.getStatus() == Enums.ApprovalStatus.APPROVED) loss = loss.add(w.getEstimatedLoss());
                }
                if (cost) summary.add("Approved wastage loss: Rs " + loss);
                summary.add("Records: " + rows.size());
            }
            case "storage" -> {
                cols.addAll(cost ? List.of("Location", "Type", "Temperature Range", "Batches", "Total Quantity", "Stock Value", "Products")
                        : List.of("Location", "Type", "Temperature Range", "Batches", "Total Quantity", "Products"));
                for (Map<String, Object> l : inventory.locationStock()) {
                    if (f.locationId() != null && !f.locationId().equals(l.get("locationId"))) continue;
                    String range = l.get("minTemp") == null && l.get("maxTemp") == null ? "Not set" : l.get("minTemp") + " to " + l.get("maxTemp") + " °C";
                    @SuppressWarnings("unchecked") List<Map<String, Object>> prods = (List<Map<String, Object>>) l.get("products");
                    String p = prods.stream().map(x -> x.get("product") + " (" + x.get("quantity") + ")").collect(Collectors.joining(", "));
                    List<Object> r = new ArrayList<>(List.of(l.get("name"), s((String) l.get("type")), range, l.get("batchCount"), l.get("totalQuantity")));
                    if (cost) r.add(l.get("stockValue"));
                    r.add(p.isEmpty() ? "-" : p);
                    rows.add(r);
                }
            }
            case "supply-analytics" -> {
                Map<String, Object> a = analytics.supplyAnalytics(from, to, "day", f.categoryId(), f.customerId());
                cols.addAll(List.of("Rank", "Product", "Quantity Supplied", "Unit", "Supply Value", "No. of Supplies"));
                @SuppressWarnings("unchecked") List<Map<String, Object>> bp = (List<Map<String, Object>>) a.get("byProduct");
                int rank = 1;
                for (Map<String, Object> r : bp) rows.add(List.of(rank++, r.get("name"), r.get("quantity"), r.get("unit"), r.get("value"), r.get("supplies")));
                summary.add("Total quantity: " + a.get("totalQuantity") + ", total value: Rs " + a.get("totalValue") + ", customers: " + a.get("customerCount"));
            }
            case "profit-loss" -> {
                Map<String, Object> pl = analytics.profitAndLoss(from, to);
                cols.addAll(List.of("Item", "Amount (Rs)"));
                String[][] lines = {{"Total purchases", "totalPurchases"}, {"Supplier return credit", "supplierReturnCredit"}, {"Supply value (revenue)", "supplyValue"},
                        {"Less: customer returns", "customerReturns"}, {"Net revenue", "netRevenue"}, {"Cost of goods supplied (COGS)", "cogs"},
                        {"Gross profit", "grossProfit"}, {"Recorded expenses", "expenses"}, {"Estimated net profit", "netProfit"},
                        {"Wastage loss", "wastageLoss"}, {"Discarded returns loss", "returnDiscardLoss"}, {"Net profit after losses", "netProfitAfterLosses"},
                        {"Inventory value (sellable, today)", "inventoryValueSellable"}, {"Inventory value (all stock, today)", "inventoryValueTotal"}};
                for (String[] l : lines) rows.add(List.of(l[0], pl.get(l[1])));
                summary.add("Gross margin: " + pl.get("grossMarginPercent") + "%");
                summary.add("Operational estimate only – not an accounting or tax statement.");
            }
            case "user-activity" -> {
                cols.addAll(List.of("Date / Time", "User", "Role", "Action", "Module", "Details", "IP"));
                for (UserActivityLog l : activityLogs.findByCreatedAtBetweenOrderByCreatedAtDesc(from.atStartOfDay(), to.plusDays(1).atStartOfDay())) {
                    rows.add(List.of(DT.format(l.getCreatedAt()), s(l.getUsername()), s(l.getRole()), pretty(l.getAction()), s(l.getModule()), s(l.getDetails()), s(l.getIpAddress())));
                }
                summary.add("Activities: " + rows.size());
            }
            default -> throw new BusinessException("Unknown report: " + key);
        }
        activity.log("REPORT_GENERATED", "Reports", def.title() + " " + fl);
        return new ReportData(key, def.title(), settings.get("business.name"), LocalDateTime.now(), me.getFullName() + " (" + me.getRole() + ")", fl, cols, rows, summary);
    }

    private boolean matchProduct(Product p, Filters f) {
        if (f.productId() != null && !p.getId().equals(f.productId())) return false;
        return f.categoryId() == null || p.getCategory().getId().equals(f.categoryId());
    }

    private static String s(String v) { return v == null || v.isBlank() ? "-" : v; }

    private static String pretty(String v) {
        if (v == null) return "-";
        String t = v.replace('_', ' ').toLowerCase();
        return Character.toUpperCase(t.charAt(0)) + t.substring(1);
    }
}
