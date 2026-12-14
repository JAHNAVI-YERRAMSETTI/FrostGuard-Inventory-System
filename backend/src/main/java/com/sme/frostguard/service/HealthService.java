package com.sme.frostguard.service;

import com.sme.frostguard.model.Enums;
import com.sme.frostguard.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Service;

import javax.sql.DataSource;
import java.io.File;
import java.lang.management.ManagementFactory;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;

/** Application and database health for the Admin. */
@Service
public class HealthService {
    private final DataSource dataSource;
    private final Environment env;
    private final UserRepository users;
    private final ProductRepository products;
    private final BatchRepository batches;
    private final StockMovementRepository movements;
    private final SupplyRepository supplies;
    private final PurchaseRepository purchases;
    private final SystemLogRepository logs;
    private final UserActivityLogRepository activity;
    private final SupportTicketRepository tickets;
    private final String uploadDir;

    public HealthService(DataSource dataSource, Environment env, UserRepository users, ProductRepository products, BatchRepository batches,
                         StockMovementRepository movements, SupplyRepository supplies, PurchaseRepository purchases, SystemLogRepository logs,
                         UserActivityLogRepository activity, SupportTicketRepository tickets, @Value("${frostguard.upload-dir}") String uploadDir) {
        this.dataSource = dataSource; this.env = env; this.users = users; this.products = products; this.batches = batches;
        this.movements = movements; this.supplies = supplies; this.purchases = purchases; this.logs = logs; this.activity = activity;
        this.tickets = tickets; this.uploadDir = uploadDir;
    }

    public Map<String, Object> health() {
        Map<String, Object> out = new LinkedHashMap<>();
        Map<String, Object> db = new LinkedHashMap<>();
        long t0 = System.currentTimeMillis();
        try (Connection c = dataSource.getConnection()) {
            DatabaseMetaData md = c.getMetaData();
            db.put("status", c.isValid(3) ? "UP" : "DOWN");
            db.put("product", md.getDatabaseProductName() + " " + md.getDatabaseProductVersion());
            db.put("url", md.getURL().replaceAll("password=[^&]*", "password=***"));
            db.put("catalog", c.getCatalog());
            db.put("responseMs", System.currentTimeMillis() - t0);
        } catch (Exception e) {
            db.put("status", "DOWN");
            db.put("error", e.getMessage());
        }
        out.put("database", db);

        Runtime rt = Runtime.getRuntime();
        long uptime = ManagementFactory.getRuntimeMXBean().getUptime();
        Duration d = Duration.ofMillis(uptime);
        Map<String, Object> app = new LinkedHashMap<>();
        app.put("status", "UP");
        app.put("name", env.getProperty("spring.application.name"));
        app.put("port", env.getProperty("local.server.port", env.getProperty("server.port")));
        app.put("javaVersion", System.getProperty("java.version"));
        app.put("uptime", d.toDays() + "d " + d.toHoursPart() + "h " + d.toMinutesPart() + "m");
        app.put("startedAt", LocalDateTime.now().minus(d).withNano(0).toString());
        app.put("memoryUsedMb", (rt.totalMemory() - rt.freeMemory()) / (1024 * 1024));
        app.put("memoryMaxMb", rt.maxMemory() / (1024 * 1024));
        app.put("processors", rt.availableProcessors());
        File up = new File(uploadDir).getAbsoluteFile();
        File probe = up.exists() ? up : up.getParentFile();
        app.put("uploadDir", up.getPath());
        app.put("diskFreeMb", probe == null ? null : probe.getUsableSpace() / (1024 * 1024));
        out.put("application", app);

        Map<String, Object> counts = new LinkedHashMap<>();
        counts.put("users", users.count());
        counts.put("activeUsers", users.countByActiveTrue());
        counts.put("products", products.count());
        counts.put("batches", batches.count());
        counts.put("stockMovements", movements.count());
        counts.put("supplies", supplies.count());
        counts.put("purchases", purchases.count());
        counts.put("systemLogs", logs.count());
        counts.put("activityLogs", activity.count());
        out.put("records", counts);

        LocalDateTime day = LocalDateTime.now().minusHours(24);
        out.put("errorsLast24h", logs.countByLevelAndCreatedAtAfter("ERROR", day));
        out.put("warningsLast24h", logs.countByLevelAndCreatedAtAfter("WARN", day));
        out.put("openTickets", tickets.countByStatus(Enums.TicketStatus.OPEN) + tickets.countByStatus(Enums.TicketStatus.IN_PROGRESS));
        out.put("checkedAt", LocalDateTime.now().withNano(0).toString());
        return out;
    }

    public Map<String, Object> adminDashboard() {
        Map<String, Object> h = health();
        Map<String, Object> out = new LinkedHashMap<>();
        Map<String, Long> roles = new LinkedHashMap<>();
        for (Enums.RoleName r : Enums.RoleName.values()) roles.put(r.name(), users.countByRole_Name(r));
        out.put("usersByRole", roles);
        out.put("activeUsers", users.countByActiveTrue());
        out.put("totalUsers", users.count());
        out.put("database", h.get("database"));
        out.put("application", h.get("application"));
        out.put("errorsLast24h", h.get("errorsLast24h"));
        out.put("warningsLast24h", h.get("warningsLast24h"));
        out.put("openTickets", h.get("openTickets"));
        out.put("recentLogs", logs.findTop500ByOrderByCreatedAtDesc().stream().limit(8).toList());
        out.put("recentActivity", activity.findTop500ByOrderByCreatedAtDesc().stream().limit(8).toList());
        return out;
    }
}
