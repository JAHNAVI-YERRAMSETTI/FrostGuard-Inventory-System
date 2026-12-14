package com.sme.frostguard.service;

import com.sme.frostguard.exception.NotFoundException;
import com.sme.frostguard.model.*;
import com.sme.frostguard.model.Enums.Severity;
import com.sme.frostguard.repository.*;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;

/** Expiry, low-stock, wastage, return and temperature alerts. Each alert has a refKey so it is raised only once. */
@Service
public class NotificationService {
    private final NotificationRepository repo;
    private final BatchRepository batches;
    private final ProductRepository products;
    private final SettingsService settings;
    private final SystemLogRepository systemLogs;
    private final SystemLogService syslog;

    public NotificationService(NotificationRepository repo, BatchRepository batches, ProductRepository products,
                               SettingsService settings, SystemLogRepository systemLogs, SystemLogService syslog) {
        this.repo = repo; this.batches = batches; this.products = products; this.settings = settings;
        this.systemLogs = systemLogs; this.syslog = syslog;
    }

    public void raise(String type, Severity sev, String title, String message, String link, String refKey, String audience) {
        if (refKey != null && repo.existsByRefKey(refKey)) return;
        Notification n = new Notification();
        n.setType(type);
        n.setSeverity(sev);
        n.setTitle(title.length() > 200 ? title.substring(0, 200) : title);
        n.setMessage(message != null && message.length() > 600 ? message.substring(0, 600) : message);
        n.setLink(link);
        n.setRefKey(refKey);
        n.setAudience(audience);
        repo.save(n);
    }

    /** low-stock check for one product (called after every stock change) */
    public void checkProduct(Long productId) {
        if (!settings.getBool("notify.lowStock")) return;
        Product p = products.findById(productId).orElse(null);
        if (p == null || !p.isActive() || p.getMinStock() == null || p.getMinStock() <= 0) return;
        long sellable = batches.sumSellable(productId, LocalDate.now());
        if (sellable < p.getMinStock()) {
            raise("LOW_STOCK", sellable == 0 ? Severity.CRITICAL : Severity.WARNING,
                    (sellable == 0 ? "Out of stock: " : "Low stock: ") + p.getName(),
                    p.getName() + " has " + sellable + " " + p.getUnit().getAbbreviation() + " sellable stock; minimum required is " + p.getMinStock() + ".",
                    "/app/inventory?status=LOW", "LOW_" + p.getId() + "_" + LocalDate.now() + (sellable == 0 ? "_OUT" : ""), "OWNER");
        }
    }

    @Transactional
    public void refreshAll() {
        LocalDate today = LocalDate.now();
        if (settings.getBool("notify.expiry")) {
            List<Integer> thresholds = settings.getIntList("expiry.alertDays");
            for (Batch b : batches.findByAvailableQuantityGreaterThanOrderByExpiryDateAsc(0)) {
                long days = ChronoUnit.DAYS.between(today, b.getExpiryDate());
                String where = b.getLocation() == null ? "unassigned location" : b.getLocation().getName();
                String what = b.getProduct().getName() + " batch " + b.getBatchNumber();
                String qty = b.getAvailableQuantity() + " " + b.getProduct().getUnit().getAbbreviation();
                if (days < 0) {
                    raise("EXPIRY", Severity.CRITICAL, "Expired: " + what, what + " expired on " + b.getExpiryDate() + ". " + qty + " in " + where + " must be removed and recorded as wastage.",
                            "/app/expiry?tab=expired", "EXPIRED_" + b.getId(), "OWNER");
                    continue;
                }
                Integer hit = null;
                for (Integer t : thresholds) if (days <= t) hit = t; // smallest threshold reached
                if (hit == null) continue;
                Severity sev = days <= 3 ? Severity.CRITICAL : days <= 15 ? Severity.WARNING : Severity.INFO;
                String title = days == 0 ? "Expires today: " + what : "Expiring in " + days + " day(s): " + what;
                raise("EXPIRY", sev, title, qty + " in " + where + " expires on " + b.getExpiryDate() + ". Supply it first (FEFO) or plan for wastage.",
                        "/app/expiry", "EXP_" + b.getId() + "_" + hit, "OWNER");
            }
        }
        if (settings.getBool("notify.lowStock")) products.findByActiveTrueOrderByNameAsc().forEach(p -> checkProduct(p.getId()));
    }

    public void temperatureAlert(TemperatureLog t) {
        if (!settings.getBool("notify.temperature")) return;
        StorageLocation l = t.getLocation();
        raise("TEMPERATURE", Severity.CRITICAL, "Abnormal temperature in " + l.getName(),
                l.getName() + " recorded " + t.getTemperature() + "°C at " + t.getRecordedAt().withNano(0) + " (allowed " + l.getMinTemp() + " to " + l.getMaxTemp() + "°C). Check the freezer and the stock inside.",
                "/app/storage?tab=temperature", "TEMP_" + t.getId(), "OWNER");
    }

    public void pending(String type, String title, String message, String link, String refKey) {
        if (!settings.getBool("notify.wastage")) return;
        raise(type, Severity.WARNING, title, message, link, refKey, "OWNER");
    }

    public void admin(String title, String message, String refKey) {
        raise("SYSTEM", Severity.WARNING, title, message, "/admin/logs", refKey, "ADMIN");
    }

    public List<Notification> list(String audience) { return repo.findTop200ByAudienceOrderByCreatedAtDesc(audience); }
    public long unread(String audience) { return repo.countByAudienceAndReadFalse(audience); }

    @Transactional
    public Notification markRead(Long id, String audience) {
        Notification n = repo.findById(id).filter(x -> audience.equals(x.getAudience())).orElseThrow(() -> NotFoundException.of("Notification", id));
        n.setRead(true);
        return n;
    }

    @Transactional
    public int markAllRead(String audience) { return repo.markAllRead(audience); }

    // ---------------- schedules ----------------

    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() { safeRefresh(); }

    @Scheduled(cron = "0 */30 * * * *")
    public void scheduled() { safeRefresh(); }

    private void safeRefresh() {
        try { refreshAll(); } catch (Exception e) { syslog.error("Notification refresh", e); }
    }

    /** nightly technical log retention clean-up (02:15) */
    @Scheduled(cron = "0 15 2 * * *")
    @Transactional
    public void cleanupLogs() {
        int days = settings.getInt("system.logRetentionDays", 90);
        LocalDateTime cutoff = LocalDateTime.now().minusDays(days);
        List<SystemLog> old = systemLogs.findAll().stream().filter(l -> l.getCreatedAt() != null && l.getCreatedAt().isBefore(cutoff)).toList();
        systemLogs.deleteAll(old);
        if (!old.isEmpty()) syslog.info("Maintenance", "Removed " + old.size() + " system log(s) older than " + days + " days");
    }
}
