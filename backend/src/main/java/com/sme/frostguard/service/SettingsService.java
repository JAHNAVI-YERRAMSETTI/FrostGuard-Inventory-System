package com.sme.frostguard.service;

import com.sme.frostguard.exception.BusinessException;
import com.sme.frostguard.model.AppSetting;
import com.sme.frostguard.repository.AppSettingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

/** Key/value settings. BUSINESS settings are managed by the Owner, SYSTEM settings by the Admin. */
@Service
public class SettingsService {
    public static final String BUSINESS = "BUSINESS";
    public static final String SYSTEM = "SYSTEM";

    /** key -> {scope, default value, description} */
    public static final Map<String, String[]> DEFAULTS = new LinkedHashMap<>();
    static {
        d("business.name", BUSINESS, "Sree Meenakshi Enterprises", "Business name shown on landing page and reports");
        d("business.type", BUSINESS, "Frozen Food Stockist and Supplier", "Business type");
        d("business.association", BUSINESS, "Super Stockist for Coastal Andhra Pradesh – Vadilal International Ltd.", "Business association");
        d("business.address", BUSINESS, "Building No. 39 & 40, IDA Street, Dowleswaram, Rajahmundry, Andhra Pradesh – 533125", "Address");
        d("business.phone", BUSINESS, "98857 90659", "Contact phone");
        d("business.email", BUSINESS, "rjysme@gmail.com", "Contact email");
        d("business.tagline", BUSINESS, "Quality is our Motto", "Tagline");
        d("business.about", BUSINESS, "Sree Meenakshi Enterprises is a frozen food stockist and supplier based in Dowleswaram, Rajahmundry, and the Super Stockist for Coastal Andhra Pradesh for Vadilal International Ltd. We supply ice creams, paneer and cheese, curd, plant-based and frozen vegetarian products, meat and seafood alternatives, burger patties and snacks to supermarkets, shops, restaurants and hotels, and take orders for functions.", "About text on landing page");
        d("expiry.alertDays", BUSINESS, "30,15,7,3,0", "Days before expiry when alerts are raised (0 = on expiry date)");
        d("expiry.soonDays", BUSINESS, "30", "A batch is 'expiring soon' when it expires within this many days");
        d("risk.highDays", BUSINESS, "7", "HIGH risk when days to expiry are at or below this value");
        d("risk.mediumDays", BUSINESS, "30", "MEDIUM risk when days to expiry are at or below this value");
        d("risk.exposureEscalation", BUSINESS, "25000", "A MEDIUM batch is escalated to HIGH when its stock value (qty x unit cost) reaches this amount (Rs)");
        d("risk.quantityEscalation", BUSINESS, "100", "A MEDIUM batch is escalated to HIGH when its quantity reaches this many units");
        d("wastage.approvalRequired", BUSINESS, "true", "Staff wastage reports need Owner approval before stock is deducted");
        d("notify.expiry", BUSINESS, "true", "Raise expiry notifications");
        d("notify.lowStock", BUSINESS, "true", "Raise low-stock notifications");
        d("notify.temperature", BUSINESS, "true", "Raise abnormal temperature notifications");
        d("notify.wastage", BUSINESS, "true", "Raise notifications for pending wastage / returns");
        d("system.appName", SYSTEM, "FrostGuard", "Application name");
        d("system.supportEmail", SYSTEM, "support@frostguard.local", "Technical support contact shown to users");
        d("system.maintenanceMode", SYSTEM, "false", "When true only Admin accounts can log in");
        d("system.maintenanceMessage", SYSTEM, "FrostGuard is under maintenance. Please try again shortly.", "Message shown during maintenance");
        d("system.logRetentionDays", SYSTEM, "90", "System logs older than this are removed by the nightly clean-up");
    }
    private static void d(String k, String scope, String v, String desc) { DEFAULTS.put(k, new String[]{scope, v, desc}); }

    private final AppSettingRepository repo;

    public SettingsService(AppSettingRepository repo) { this.repo = repo; }

    @Transactional
    public void ensureDefaults() {
        DEFAULTS.forEach((k, v) -> {
            if (!repo.existsById(k)) repo.save(new AppSetting(k, v[1], v[0], v[2]));
        });
    }

    public String get(String key) {
        return repo.findById(key).map(AppSetting::getValue)
                .orElseGet(() -> DEFAULTS.containsKey(key) ? DEFAULTS.get(key)[1] : null);
    }

    public int getInt(String key, int def) {
        try { return Integer.parseInt(get(key).trim()); } catch (Exception e) { return def; }
    }

    public BigDecimal getDecimal(String key, BigDecimal def) {
        try { return new BigDecimal(get(key).trim()); } catch (Exception e) { return def; }
    }

    public boolean getBool(String key) { return "true".equalsIgnoreCase(String.valueOf(get(key)).trim()); }

    public List<Integer> getIntList(String key) {
        try {
            return Arrays.stream(get(key).split(",")).map(String::trim).filter(s -> !s.isEmpty())
                    .map(Integer::parseInt).sorted(Comparator.reverseOrder()).distinct().collect(Collectors.toList());
        } catch (Exception e) { return List.of(30, 15, 7, 3, 0); }
    }

    public List<AppSetting> byScope(String scope) {
        return repo.findByScope(scope).stream().sorted(Comparator.comparing(AppSetting::getKey)).toList();
    }

    public Map<String, String> mapByScope(String scope) {
        Map<String, String> m = new LinkedHashMap<>();
        byScope(scope).forEach(s -> m.put(s.getKey(), s.getValue()));
        return m;
    }

    @Transactional
    public Map<String, String> update(String scope, Map<String, String> values) {
        values.forEach((k, v) -> {
            AppSetting s = repo.findById(k).orElseThrow(() -> new BusinessException("Unknown setting: " + k));
            if (!scope.equals(s.getScope())) throw new BusinessException("Setting " + k + " cannot be changed here");
            validate(k, v);
            s.setValue(v == null ? "" : v.trim());
            repo.save(s);
        });
        return mapByScope(scope);
    }

    private void validate(String k, String v) {
        if (k.startsWith("risk.") || k.equals("expiry.soonDays") || k.equals("system.logRetentionDays")) {
            try { if (new BigDecimal(v.trim()).signum() < 0) throw new NumberFormatException(); }
            catch (Exception e) { throw new BusinessException("Setting " + k + " must be a positive number"); }
        }
        if (k.equals("expiry.alertDays")) {
            try { for (String p : v.split(",")) if (Integer.parseInt(p.trim()) < 0) throw new NumberFormatException(); }
            catch (Exception e) { throw new BusinessException("Expiry alert days must be a comma separated list such as 30,15,7,3,0"); }
        }
        if (k.equals("risk.highDays") || k.equals("risk.mediumDays")) {
            int high = k.equals("risk.highDays") ? Integer.parseInt(v.trim()) : getInt("risk.highDays", 7);
            int med = k.equals("risk.mediumDays") ? Integer.parseInt(v.trim()) : getInt("risk.mediumDays", 30);
            if (high >= med) throw new BusinessException("High-risk days must be smaller than medium-risk days");
        }
    }
}
