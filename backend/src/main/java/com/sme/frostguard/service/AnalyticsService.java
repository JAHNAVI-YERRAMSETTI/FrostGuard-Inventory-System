package com.sme.frostguard.service;

import com.sme.frostguard.dto.StockDtos.BatchDto;
import com.sme.frostguard.dto.StockDtos.ProductStockDto;
import com.sme.frostguard.model.*;
import com.sme.frostguard.model.Enums.*;
import com.sme.frostguard.repository.*;
import com.sme.frostguard.security.SecurityUtils;
import com.sme.frostguard.security.UserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Dashboards, descriptive supply analytics and the operational profit & loss estimate. All figures come from recorded transactions. */
@Service
@Transactional(readOnly = true)
public class AnalyticsService {
    private final BatchRepository batches;
    private final ProductRepository products;
    private final PurchaseRepository purchases;
    private final SupplyItemRepository supplyItems;
    private final WastageRepository wastage;
    private final StockReturnRepository returns;
    private final ExpenseRepository expenses;
    private final StockMovementRepository movements;
    private final TemperatureLogRepository temps;
    private final InventoryService inventory;
    private final RiskService risk;
    private final SettingsService settings;

    public AnalyticsService(BatchRepository batches, ProductRepository products, PurchaseRepository purchases, SupplyItemRepository supplyItems,
                            WastageRepository wastage, StockReturnRepository returns, ExpenseRepository expenses, StockMovementRepository movements,
                            TemperatureLogRepository temps, InventoryService inventory, RiskService risk, SettingsService settings) {
        this.batches = batches; this.products = products; this.purchases = purchases; this.supplyItems = supplyItems;
        this.wastage = wastage; this.returns = returns; this.expenses = expenses; this.movements = movements; this.temps = temps;
        this.inventory = inventory; this.risk = risk; this.settings = settings;
    }

    private static BigDecimal m(BigDecimal v) { return (v == null ? BigDecimal.ZERO : v).setScale(2, RoundingMode.HALF_UP); }
    private static BigDecimal mul(BigDecimal a, int q) { return (a == null ? BigDecimal.ZERO : a).multiply(BigDecimal.valueOf(q)); }

    // =====================================================================================
    // Owner dashboard
    // =====================================================================================

    public Map<String, Object> ownerDashboard() {
        LocalDate today = LocalDate.now();
        int soon = settings.getInt("expiry.soonDays", 30);
        List<Batch> withStock = batches.findByAvailableQuantityGreaterThanOrderByExpiryDateAsc(0);
        List<ProductStockDto> stock = inventory.productStock(false);

        long sellable = stock.stream().mapToLong(ProductStockDto::sellableQuantity).sum();
        long low = stock.stream().filter(s -> !s.status().equals("IN_STOCK")).count();
        long expSoon = withStock.stream().filter(b -> { long d = risk.daysToExpiry(b); return d >= 0 && d <= soon; }).count();
        long expired = withStock.stream().filter(b -> risk.daysToExpiry(b) < 0).count();
        BigDecimal invValue = withStock.stream().filter(risk::sellable).map(risk::exposure).reduce(BigDecimal.ZERO, BigDecimal::add);

        LocalDateTime start = today.atStartOfDay(), end = today.plusDays(1).atStartOfDay();
        long receivedToday = nz(movements.sumChange(MovementType.STOCK_IN, start, end));
        long suppliedToday = -nz(movements.sumChange(MovementType.STOCK_OUT, start, end));
        List<SupplyItem> todaySupply = supplyItems.findCompletedBetween(today, today);
        BigDecimal suppliedValue = todaySupply.stream().map(SupplyItem::getLineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        List<Wastage> todayWaste = wastage.findByStatusAndWastageDateBetween(ApprovalStatus.APPROVED, today, today);
        long wasteQty = todayWaste.stream().mapToLong(Wastage::getQuantity).sum();
        BigDecimal wasteLoss = todayWaste.stream().map(Wastage::getEstimatedLoss).reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> cards = new LinkedHashMap<>();
        cards.put("activeProducts", products.countByActiveTrue());
        cards.put("totalAvailableStock", sellable);
        cards.put("lowStockProducts", low);
        cards.put("expiringSoonBatches", expSoon);
        cards.put("expiredBatches", expired);
        cards.put("todayReceived", receivedToday);
        cards.put("todaySupplied", suppliedToday);
        cards.put("todaySuppliedValue", m(suppliedValue));
        cards.put("todayWastage", wasteQty);
        cards.put("todayWastageLoss", m(wasteLoss));
        cards.put("inventoryValue", m(invValue));
        cards.put("pendingWastage", wastage.countByStatus(ApprovalStatus.PENDING));
        cards.put("pendingReturns", returns.countByStatus(ReturnStatus.PENDING));
        cards.put("expiringSoonDays", soon);

        Map<String, Object> charts = new LinkedHashMap<>();
        Map<String, Long> byCat = new TreeMap<>();
        stock.forEach(s -> byCat.merge(s.category(), s.sellableQuantity(), Long::sum));
        charts.put("categoryStock", byCat.entrySet().stream().filter(e -> e.getValue() > 0).map(e -> Map.of("name", e.getKey(), "value", e.getValue())).toList());

        Map<String, long[]> riskDist = new LinkedHashMap<>();
        for (String l : List.of("LOW", "MEDIUM", "HIGH", "CRITICAL")) riskDist.put(l, new long[2]);
        withStock.forEach(b -> { long[] a = riskDist.get(risk.assess(b).level()); if (a != null) { a[0]++; a[1] += b.getAvailableQuantity(); } });
        charts.put("riskDistribution", riskDist.entrySet().stream().map(e -> Map.of("name", e.getKey(), "batches", e.getValue()[0], "quantity", e.getValue()[1])).toList());

        Map<String, Long> statusCount = new LinkedHashMap<>();
        statusCount.put("IN_STOCK", 0L); statusCount.put("LOW_STOCK", 0L); statusCount.put("OUT_OF_STOCK", 0L);
        stock.forEach(s -> statusCount.merge(s.status(), 1L, Long::sum));
        charts.put("stockStatus", statusCount.entrySet().stream().map(e -> Map.of("name", e.getKey(), "value", e.getValue())).toList());

        List<Map<String, Object>> rvs = new ArrayList<>();
        List<StockMovement> recentMoves = movements.findByCreatedAtBetweenOrderByCreatedAtDesc(today.minusDays(13).atStartOfDay(), end);
        for (int i = 13; i >= 0; i--) {
            LocalDate d = today.minusDays(i);
            long in = recentMoves.stream().filter(x -> x.getMovementType() == MovementType.STOCK_IN && x.getCreatedAt().toLocalDate().equals(d)).mapToLong(StockMovement::getChangeQuantity).sum();
            long out = -recentMoves.stream().filter(x -> x.getMovementType() == MovementType.STOCK_OUT && x.getCreatedAt().toLocalDate().equals(d)).mapToLong(StockMovement::getChangeQuantity).sum();
            rvs.add(Map.of("date", d.toString(), "received", in, "supplied", out));
        }
        charts.put("receivedVsSupplied", rvs);

        List<Wastage> month = wastage.findByStatusAndWastageDateBetween(ApprovalStatus.APPROVED, today.minusDays(29), today);
        charts.put("wastageByProduct", groupWaste(month, w -> w.getProduct().getName()));
        charts.put("wastageByCategory", groupWaste(month, w -> w.getProduct().getCategory().getName()));

        Map<String, Object> alerts = new LinkedHashMap<>();
        alerts.put("lowStock", stock.stream().filter(s -> !s.status().equals("IN_STOCK")).limit(6)
                .map(s -> Map.of("productId", s.productId(), "name", s.name(), "available", s.sellableQuantity(), "minimum", s.minStock(), "unit", s.unit(), "status", s.status())).toList());
        alerts.put("upcomingExpiry", withStock.stream().filter(b -> { long d = risk.daysToExpiry(b); return d >= 0 && d <= soon; }).limit(6).map(b -> risk.toDto(b, true)).toList());
        alerts.put("expired", withStock.stream().filter(b -> risk.daysToExpiry(b) < 0).limit(6).map(b -> risk.toDto(b, true)).toList());
        alerts.put("abnormalTemperatures", temps.findByOutOfRangeTrueAndRecordedAtAfterOrderByRecordedAtDesc(LocalDateTime.now().minusDays(7)).stream().limit(6)
                .map(t -> Map.of("id", t.getId(), "location", t.getLocation().getName(), "temperature", t.getTemperature(), "recordedAt", t.getRecordedAt().toString(),
                        "range", t.getLocation().getMinTemp() + " to " + t.getLocation().getMaxTemp())).toList());
        alerts.put("recentIncoming", movements.findTop500ByOrderByCreatedAtDesc().stream().filter(x -> x.getMovementType() == MovementType.STOCK_IN).limit(6)
                .map(x -> Map.of("id", x.getId(), "product", x.getProduct().getName(), "batch", x.getBatch().getBatchNumber(), "quantity", x.getChangeQuantity(),
                        "at", x.getCreatedAt().toString(), "location", x.getBatch().getLocation() == null ? "Unassigned" : x.getBatch().getLocation().getName())).toList());

        return Map.of("cards", cards, "charts", charts, "alerts", alerts, "generatedAt", LocalDateTime.now().toString());
    }

    private List<Map<String, Object>> groupWaste(List<Wastage> list, Function<Wastage, String> key) {
        Map<String, long[]> q = new TreeMap<>();
        Map<String, BigDecimal> v = new HashMap<>();
        list.forEach(w -> { q.computeIfAbsent(key.apply(w), k -> new long[1])[0] += w.getQuantity(); v.merge(key.apply(w), w.getEstimatedLoss(), BigDecimal::add); });
        return q.entrySet().stream().map(e -> Map.<String, Object>of("name", e.getKey(), "quantity", e.getValue()[0], "loss", m(v.get(e.getKey()))))
                .sorted((a, b) -> Long.compare((Long) b.get("quantity"), (Long) a.get("quantity"))).toList();
    }

    private static long nz(Long v) { return v == null ? 0 : v; }

    // =====================================================================================
    // Staff dashboard (no financial values)
    // =====================================================================================

    public Map<String, Object> staffDashboard() {
        UserPrincipal me = SecurityUtils.current();
        int soon = settings.getInt("expiry.soonDays", 30);
        List<Batch> withStock = batches.findByAvailableQuantityGreaterThanOrderByExpiryDateAsc(0);
        LocalDate today = LocalDate.now();
        List<StockMovement> mine = movements.findByUser_IdOrderByCreatedAtDesc(me.getId());
        long myIn = mine.stream().filter(x -> x.getCreatedAt().toLocalDate().equals(today) && x.getMovementType() == MovementType.STOCK_IN).mapToLong(StockMovement::getChangeQuantity).sum();
        long myOut = -mine.stream().filter(x -> x.getCreatedAt().toLocalDate().equals(today) && x.getMovementType() == MovementType.STOCK_OUT).mapToLong(StockMovement::getChangeQuantity).sum();
        List<ProductStockDto> stock = inventory.productStock(false);
        Map<String, Object> cards = new LinkedHashMap<>();
        cards.put("activeProducts", stock.size());
        cards.put("sellableStock", stock.stream().mapToLong(ProductStockDto::sellableQuantity).sum());
        cards.put("lowStockProducts", stock.stream().filter(s -> !s.status().equals("IN_STOCK")).count());
        cards.put("expiringSoonBatches", withStock.stream().filter(b -> { long d = risk.daysToExpiry(b); return d >= 0 && d <= soon; }).count());
        cards.put("expiredBatches", withStock.stream().filter(b -> risk.daysToExpiry(b) < 0).count());
        cards.put("myReceivedToday", myIn);
        cards.put("mySuppliedToday", myOut);
        List<BatchDto> expiring = withStock.stream().filter(b -> risk.daysToExpiry(b) <= soon).limit(8).map(b -> risk.toDto(b, false)).toList();
        return Map.of("cards", cards, "expiring", expiring,
                "lowStock", stock.stream().filter(s -> !s.status().equals("IN_STOCK")).limit(8).toList(),
                "recentActivity", mine.stream().limit(10).map(x -> Map.of("id", x.getId(), "type", x.getMovementType().name(), "product", x.getProduct().getName(),
                        "batch", x.getBatch().getBatchNumber(), "change", x.getChangeQuantity(), "at", x.getCreatedAt().toString())).toList());
    }

    // =====================================================================================
    // Supply analytics (descriptive only)
    // =====================================================================================

    public Map<String, Object> supplyAnalytics(LocalDate from, LocalDate to, String groupBy, Long categoryId, Long customerId) {
        List<SupplyItem> items = supplyItems.findCompletedBetween(from, to).stream()
                .filter(i -> categoryId == null || i.getProduct().getCategory().getId().equals(categoryId))
                .filter(i -> customerId == null || i.getSupply().getCustomer().getId().equals(customerId)).toList();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("from", from.toString());
        out.put("to", to.toString());
        out.put("groupBy", groupBy);
        out.put("totalQuantity", items.stream().mapToLong(SupplyItem::getQuantity).sum());
        out.put("totalValue", m(items.stream().map(SupplyItem::getLineTotal).reduce(BigDecimal.ZERO, BigDecimal::add)));
        out.put("supplyCount", items.stream().map(i -> i.getSupply().getId()).distinct().count());
        out.put("customerCount", items.stream().map(i -> i.getSupply().getCustomer().getId()).distinct().count());

        out.put("byProduct", agg(items, i -> i.getProduct().getName(), i -> i.getProduct().getUnit().getAbbreviation()));
        out.put("byCustomer", agg(items, i -> i.getSupply().getCustomer().getBusinessName(), i -> ""));
        out.put("byCategory", agg(items, i -> i.getProduct().getCategory().getName(), i -> ""));

        Map<LocalDate, long[]> qty = new TreeMap<>();
        Map<LocalDate, BigDecimal> val = new TreeMap<>();
        LocalDate cursor = bucket(from, groupBy);
        while (!cursor.isAfter(to)) { qty.put(cursor, new long[1]); val.put(cursor, BigDecimal.ZERO); cursor = next(cursor, groupBy); }
        for (SupplyItem i : items) {
            LocalDate b = bucket(i.getSupply().getSupplyDate(), groupBy);
            qty.computeIfAbsent(b, k -> new long[1])[0] += i.getQuantity();
            val.merge(b, i.getLineTotal(), BigDecimal::add);
        }
        out.put("trend", qty.entrySet().stream().map(e -> Map.of("period", label(e.getKey(), groupBy), "quantity", e.getValue()[0], "value", m(val.get(e.getKey())))).toList());
        return out;
    }

    private List<Map<String, Object>> agg(List<SupplyItem> items, Function<SupplyItem, String> key, Function<SupplyItem, String> unit) {
        Map<String, Object[]> map = new HashMap<>();
        for (SupplyItem i : items) {
            Object[] a = map.computeIfAbsent(key.apply(i), k -> new Object[]{0L, BigDecimal.ZERO, new HashSet<Long>(), unit.apply(i)});
            a[0] = (Long) a[0] + i.getQuantity();
            a[1] = ((BigDecimal) a[1]).add(i.getLineTotal());
            @SuppressWarnings("unchecked") Set<Long> s = (Set<Long>) a[2];
            s.add(i.getSupply().getId());
        }
        return map.entrySet().stream().map(e -> {
                    Map<String, Object> r = new LinkedHashMap<>();
                    r.put("name", e.getKey());
                    r.put("quantity", e.getValue()[0]);
                    r.put("value", m((BigDecimal) e.getValue()[1]));
                    r.put("supplies", ((Set<?>) e.getValue()[2]).size());
                    r.put("unit", e.getValue()[3]);
                    return r;
                }).sorted((a, b) -> Long.compare((Long) b.get("quantity"), (Long) a.get("quantity"))).collect(Collectors.toList());
    }

    private static LocalDate bucket(LocalDate d, String g) {
        return switch (g) {
            case "week" -> d.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            case "month" -> d.withDayOfMonth(1);
            default -> d;
        };
    }

    private static LocalDate next(LocalDate d, String g) {
        return switch (g) { case "week" -> d.plusWeeks(1); case "month" -> d.plusMonths(1); default -> d.plusDays(1); };
    }

    private static String label(LocalDate d, String g) {
        return switch (g) {
            case "week" -> "Wk of " + d;
            case "month" -> d.getMonth().toString().substring(0, 3) + " " + d.getYear();
            default -> d.toString();
        };
    }

    // =====================================================================================
    // Profit & loss (operational estimate)
    // =====================================================================================

    public Map<String, Object> profitAndLoss(LocalDate from, LocalDate to) {
        BigDecimal purchasesTotal = purchases.findByPurchaseDateBetweenOrderByPurchaseDateDesc(from, to).stream()
                .filter(p -> p.getStatus() == TxnStatus.COMPLETED).map(Purchase::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);

        List<SupplyItem> items = supplyItems.findCompletedBetween(from, to);
        BigDecimal supplyValue = items.stream().map(SupplyItem::getLineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal supplyCost = items.stream().map(i -> mul(i.getUnitCost(), i.getQuantity())).reduce(BigDecimal.ZERO, BigDecimal::add);

        List<StockReturn> rets = returns.findByReturnDateBetween(from, to);
        List<StockReturn> custApproved = rets.stream().filter(r -> r.getReturnType() == ReturnType.CUSTOMER
                && (r.getStatus() == ReturnStatus.APPROVED_RESTOCK || r.getStatus() == ReturnStatus.APPROVED_DISCARD)).toList();
        BigDecimal returnRevenue = custApproved.stream().map(r -> mul(r.getUnitPrice(), r.getQuantity())).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal returnCost = custApproved.stream().map(r -> mul(r.getUnitCost(), r.getQuantity())).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal discardLoss = custApproved.stream().filter(r -> r.getStatus() == ReturnStatus.APPROVED_DISCARD)
                .map(r -> mul(r.getUnitCost(), r.getQuantity())).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal supplierCredit = rets.stream().filter(r -> r.getReturnType() == ReturnType.SUPPLIER && r.getStatus() == ReturnStatus.APPROVED)
                .map(r -> mul(r.getUnitCost(), r.getQuantity())).reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal revenue = supplyValue.subtract(returnRevenue);
        BigDecimal cogs = supplyCost.subtract(returnCost);
        BigDecimal gross = revenue.subtract(cogs);
        List<Wastage> waste = wastage.findByStatusAndWastageDateBetween(ApprovalStatus.APPROVED, from, to);
        BigDecimal wasteLoss = waste.stream().map(Wastage::getEstimatedLoss).reduce(BigDecimal.ZERO, BigDecimal::add);
        List<Expense> exp = expenses.findByExpenseDateBetweenOrderByExpenseDateDesc(from, to);
        BigDecimal expTotal = exp.stream().map(Expense::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal net = gross.subtract(expTotal);
        BigDecimal netAfterLosses = net.subtract(wasteLoss).subtract(discardLoss);

        List<Batch> withStock = batches.findByAvailableQuantityGreaterThanOrderByExpiryDateAsc(0);
        BigDecimal invSellable = withStock.stream().filter(risk::sellable).map(risk::exposure).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal invTotal = withStock.stream().map(risk::exposure).reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("from", from.toString());
        out.put("to", to.toString());
        out.put("totalPurchases", m(purchasesTotal));
        out.put("supplierReturnCredit", m(supplierCredit));
        out.put("supplyValue", m(supplyValue));
        out.put("customerReturns", m(returnRevenue));
        out.put("netRevenue", m(revenue));
        out.put("cogs", m(cogs));
        out.put("grossProfit", m(gross));
        out.put("grossMarginPercent", revenue.signum() == 0 ? BigDecimal.ZERO : gross.multiply(BigDecimal.valueOf(100)).divide(revenue, 1, RoundingMode.HALF_UP));
        out.put("expenses", m(expTotal));
        out.put("netProfit", m(net));
        out.put("wastageLoss", m(wasteLoss));
        out.put("returnDiscardLoss", m(discardLoss));
        out.put("netProfitAfterLosses", m(netAfterLosses));
        out.put("inventoryValueSellable", m(invSellable));
        out.put("inventoryValueTotal", m(invTotal));
        out.put("formulae", List.of(
                "Purchase cost = purchased quantity x purchase price (completed purchases)",
                "Supply value = supplied quantity x selling price (completed supplies)",
                "Net revenue = supply value - approved customer returns (at the price they were sold)",
                "COGS = supplied quantity x the supplied batch's actual unit cost, less the cost of approved customer returns",
                "Gross profit = net revenue - COGS",
                "Net profit = gross profit - recorded expenses",
                "Wastage loss = approved wasted quantity x batch unit cost (never part of COGS, so it is counted once)",
                "Net profit after losses = net profit - wastage loss - cost of discarded customer returns"));

        Map<String, BigDecimal> expByCat = new TreeMap<>();
        exp.forEach(e -> expByCat.merge(e.getCategory(), e.getAmount(), BigDecimal::add));
        out.put("expensesByCategory", expByCat.entrySet().stream().map(e -> Map.of("name", e.getKey(), "value", m(e.getValue()))).toList());

        // monthly trend inside the range
        List<Map<String, Object>> trend = new ArrayList<>();
        for (LocalDate mth = from.withDayOfMonth(1); !mth.isAfter(to); mth = mth.plusMonths(1)) {
            LocalDate a = mth.isBefore(from) ? from : mth, b = mth.plusMonths(1).minusDays(1).isAfter(to) ? to : mth.plusMonths(1).minusDays(1);
            BigDecimal rev = BigDecimal.ZERO, cost = BigDecimal.ZERO;
            for (SupplyItem i : items) if (!i.getSupply().getSupplyDate().isBefore(a) && !i.getSupply().getSupplyDate().isAfter(b)) { rev = rev.add(i.getLineTotal()); cost = cost.add(mul(i.getUnitCost(), i.getQuantity())); }
            for (StockReturn r : custApproved) if (!r.getReturnDate().isBefore(a) && !r.getReturnDate().isAfter(b)) { rev = rev.subtract(mul(r.getUnitPrice(), r.getQuantity())); cost = cost.subtract(mul(r.getUnitCost(), r.getQuantity())); }
            BigDecimal e = BigDecimal.ZERO;
            for (Expense x : exp) if (!x.getExpenseDate().isBefore(a) && !x.getExpenseDate().isAfter(b)) e = e.add(x.getAmount());
            BigDecimal w = BigDecimal.ZERO;
            for (Wastage x : waste) if (!x.getWastageDate().isBefore(a) && !x.getWastageDate().isAfter(b)) w = w.add(x.getEstimatedLoss());
            trend.add(Map.of("period", mth.getMonth().toString().substring(0, 3) + " " + mth.getYear(), "revenue", m(rev), "cogs", m(cost),
                    "grossProfit", m(rev.subtract(cost)), "expenses", m(e), "wastage", m(w), "netProfit", m(rev.subtract(cost).subtract(e))));
        }
        out.put("monthly", trend);
        return out;
    }

    public long daysBetween(LocalDate a, LocalDate b) { return ChronoUnit.DAYS.between(a, b); }
}
