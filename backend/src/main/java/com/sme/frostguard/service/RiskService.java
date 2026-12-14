package com.sme.frostguard.service;

import com.sme.frostguard.dto.StockDtos.BatchDto;
import com.sme.frostguard.model.Batch;
import com.sme.frostguard.model.Enums.BatchStatus;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * Transparent, rule-based expiry risk (no AI):
 *  CRITICAL : expired or expires today (cannot be supplied)
 *  HIGH     : days to expiry <= risk.highDays, or MEDIUM batch whose stock value >= risk.exposureEscalation
 *             or quantity >= risk.quantityEscalation
 *  MEDIUM   : days to expiry <= risk.mediumDays
 *  LOW      : more shelf life than that
 *  NONE     : batch has no remaining stock
 * Score (0-100) = 70% time pressure + 30% value exposure, CRITICAL = 100.
 */
@Service
public class RiskService {
    private final SettingsService settings;

    public RiskService(SettingsService settings) { this.settings = settings; }

    public record Risk(String level, int score, String reason) {}

    public static LocalDate today() { return LocalDate.now(); }

    public long daysToExpiry(Batch b) { return ChronoUnit.DAYS.between(today(), b.getExpiryDate()); }

    public String expiryState(Batch b) {
        long d = daysToExpiry(b);
        if (d < 0) return "EXPIRED";
        if (d == 0) return "TODAY";
        if (d <= settings.getInt("expiry.soonDays", 30)) return "SOON";
        return "OK";
    }

    /** sellable = active status, has stock and expiry date is after today */
    public boolean sellable(Batch b) {
        return b.getStatus() == BatchStatus.ACTIVE && b.getAvailableQuantity() > 0 && b.getExpiryDate().isAfter(today());
    }

    public BigDecimal exposure(Batch b) {
        return b.getUnitCost().multiply(BigDecimal.valueOf(b.getAvailableQuantity())).setScale(2, RoundingMode.HALF_UP);
    }

    public Risk assess(Batch b) {
        int qty = b.getAvailableQuantity();
        long d = daysToExpiry(b);
        String unit = b.getProduct().getUnit() == null ? "units" : b.getProduct().getUnit().getName().toLowerCase();
        if (qty <= 0) return new Risk("NONE", 0, "No stock remaining in this batch");
        int high = settings.getInt("risk.highDays", 7);
        int med = settings.getInt("risk.mediumDays", 30);
        BigDecimal expLimit = settings.getDecimal("risk.exposureEscalation", new BigDecimal("25000"));
        int qtyLimit = settings.getInt("risk.quantityEscalation", 100);
        BigDecimal exposure = exposure(b);
        String where = b.getLocation() == null ? "unassigned location" : b.getLocation().getName();

        if (d < 0) return new Risk("CRITICAL", 100, "Expired " + (-d) + " day(s) ago – " + qty + " " + unit + " (Rs " + exposure + ") in " + where + " must not be supplied");
        if (d == 0) return new Risk("CRITICAL", 100, "Expires today – " + qty + " " + unit + " in " + where + " can no longer be supplied");

        double time = Math.max(0, 1.0 - (double) d / (med * 2.0));
        double value = expLimit.signum() == 0 ? 0 : Math.min(1.0, exposure.doubleValue() / expLimit.doubleValue());
        int score = (int) Math.round(time * 70 + value * 30);

        if (d <= high) return new Risk("HIGH", Math.max(score, 60), d + " day(s) left (high-risk limit " + high + " days) – " + qty + " " + unit + " in " + where);
        if (d <= med) {
            boolean bigValue = exposure.compareTo(expLimit) >= 0;
            boolean bigQty = qty >= qtyLimit;
            if (bigValue || bigQty) {
                return new Risk("HIGH", Math.max(score, 60), d + " days left with large exposure (" + (bigQty ? qty + " " + unit : "Rs " + exposure)
                        + " ≥ escalation limit) – escalated from MEDIUM, in " + where);
            }
            return new Risk("MEDIUM", Math.max(score, 30), d + " days left (medium-risk limit " + med + " days) – " + qty + " " + unit + " in " + where);
        }
        return new Risk("LOW", Math.min(score, 29), d + " days of shelf life left – " + qty + " " + unit);
    }

    public BatchDto toDto(Batch b, boolean showCost) {
        Risk r = assess(b);
        return new BatchDto(b.getId(), b.getProduct().getId(), b.getProduct().getCode(), b.getProduct().getName(),
                b.getProduct().getCategory().getName(), b.getProduct().getUnit().getAbbreviation(), b.getBatchNumber(),
                b.getSupplier() == null ? null : b.getSupplier().getId(), b.getSupplier() == null ? null : b.getSupplier().getName(),
                b.getManufacturingDate(), b.getReceivedDate(), b.getExpiryDate(), daysToExpiry(b), expiryState(b),
                b.getReceivedQuantity(), b.getAvailableQuantity(),
                showCost ? b.getUnitCost() : null, showCost ? exposure(b) : null,
                b.getLocation() == null ? null : b.getLocation().getId(), b.getLocation() == null ? null : b.getLocation().getName(),
                b.getStatus().name(), sellable(b), r.level(), r.score(), r.reason(), b.getInvoiceReference(), b.getRemarks(), b.isDemo());
    }
}
