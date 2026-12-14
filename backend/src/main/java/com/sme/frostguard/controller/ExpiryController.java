package com.sme.frostguard.controller;

import com.sme.frostguard.util.Access;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;

import com.sme.frostguard.dto.StockDtos.BatchDto;
import com.sme.frostguard.service.*;

/** Expiry monitoring and rule-based risk scoring. */
@RestController
@RequestMapping("/api/expiry")
public class ExpiryController {
    private final InventoryService inventory;
    private final SettingsService settings;
    public ExpiryController(InventoryService inventory, SettingsService settings) { this.inventory = inventory; this.settings = settings; }

    @PreAuthorize(Access.EXPIRY_VIEW)
    @GetMapping
    public Map<String, Object> overview() {
        int soon = settings.getInt("expiry.soonDays", 30);
        List<BatchDto> all = inventory.listBatches(null, null, false);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("soonDays", soon);
        m.put("rules", Map.of("highDays", settings.getInt("risk.highDays", 7), "mediumDays", settings.getInt("risk.mediumDays", 30),
                "exposureEscalation", settings.get("risk.exposureEscalation"), "quantityEscalation", settings.get("risk.quantityEscalation"),
                "alertDays", settings.get("expiry.alertDays")));
        m.put("expired", all.stream().filter(b -> b.daysToExpiry() < 0).toList());
        m.put("today", all.stream().filter(b -> b.daysToExpiry() == 0).toList());
        m.put("upcoming", all.stream().filter(b -> b.daysToExpiry() > 0 && b.daysToExpiry() <= soon).toList());
        m.put("risk", all.stream().sorted(Comparator.comparingInt(BatchDto::riskScore).reversed().thenComparingLong(BatchDto::daysToExpiry)).toList());
        return m;
    }
}
