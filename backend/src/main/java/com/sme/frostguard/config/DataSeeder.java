package com.sme.frostguard.config;

import com.sme.frostguard.model.*;
import com.sme.frostguard.model.Enums.RoleName;
import com.sme.frostguard.repository.*;
import com.sme.frostguard.service.DemoDataService;
import com.sme.frostguard.service.SettingsService;
import com.sme.frostguard.service.SystemLogService;
import com.sme.frostguard.util.Perms;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.*;

/**
 * Creates reference data on first start: roles, permissions, units, the 9 initial categories, default settings,
 * the protected Admin account and (optionally) demo Owner / Staff accounts with DEMO DATA.
 */
@Component
@Order(1)
public class DataSeeder implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final RoleRepository roles;
    private final PermissionRepository permissions;
    private final UnitRepository units;
    private final CategoryRepository categories;
    private final UserRepository users;
    private final ProductRepository products;
    private final PasswordEncoder encoder;
    private final SettingsService settings;
    private final DemoDataService demo;
    private final SystemLogService syslog;
    private final TransactionTemplate tx;
    private final boolean demoEnabled;

    public DataSeeder(RoleRepository roles, PermissionRepository permissions, UnitRepository units, CategoryRepository categories,
                      UserRepository users, ProductRepository products, PasswordEncoder encoder, SettingsService settings,
                      DemoDataService demo, SystemLogService syslog, TransactionTemplate tx,
                      @Value("${frostguard.demo-data}") boolean demoEnabled) {
        this.roles = roles; this.permissions = permissions; this.units = units; this.categories = categories; this.users = users;
        this.products = products; this.encoder = encoder; this.settings = settings; this.demo = demo; this.syslog = syslog;
        this.tx = tx; this.demoEnabled = demoEnabled;
    }

    @Override
    public void run(String... args) {
        tx.executeWithoutResult(s -> seedReference());
        if (demoEnabled && products.count() == 0 && users.countByRole_Name(RoleName.OWNER) == 0) {
            try {
                tx.executeWithoutResult(s -> {
                    User owner = user("owner", "Demo Owner (Sree Meenakshi)", RoleName.OWNER, "Owner@123", true);
                    User staff = user("staff", "Demo Staff Member", RoleName.STAFF, "Staff@123", true);
                    staff.setPermissions(new HashSet<>(permissions.findByCodeIn(List.of(Perms.STAFF_DEFAULTS))));
                    staff.getPermissions().add(permissions.findByCode(Perms.STOCK_IN).orElseThrow());
                    staff.getPermissions().add(permissions.findByCode(Perms.REPORT_VIEW).orElseThrow());
                    users.save(staff);
                    demo.seed(owner, staff);
                });
                log.info("DEMO DATA created. Demo logins: owner / Owner@123, staff / Staff@123");
            } catch (Exception e) {
                syslog.error("Demo data seeding", e);
                log.error("Demo data seeding failed: {}", e.getMessage(), e);
            }
        }
        syslog.info("Startup", "FrostGuard started");
    }

    private void seedReference() {
        for (RoleName r : RoleName.values()) {
            if (roles.findByName(r).isEmpty()) roles.save(new Role(null, r, switch (r) {
                case ADMIN -> "Development team – technical administration";
                case OWNER -> "Shop owner – full business authority";
                case STAFF -> "Business employee – permissions configured by the Owner";
            }));
        }
        Perms.ALL.forEach((code, meta) -> {
            if (permissions.findByCode(code).isEmpty()) permissions.save(new Permission(null, code, meta[1], meta[0]));
        });
        String[][] u = {{"Carton", "ctn"}, {"Box", "box"}, {"Pack", "pck"}, {"Piece", "pc"}, {"Kilogram", "kg"}, {"Litre", "ltr"}, {"Tray", "tray"}};
        for (String[] x : u) if (units.findByNameIgnoreCase(x[0]).isEmpty()) units.save(new Unit(null, x[0], x[1]));
        String[][] cats = {
                {"Ice Cream", "icecream", "Cones, cups, bars, family packs and bulk ice creams"},
                {"Paneer and Cheese", "paneer", "Fresh paneer, cheese slices and blocks"},
                {"Curd", "curd", "Curd cups, buckets and dairy"},
                {"Plant-Based Products", "plant", "Soy cutlets, soy balls and plant-based foods"},
                {"Frozen Vegetarian Products", "veg", "Veg nuggets, veg egg and frozen vegetarian items"},
                {"Frozen Meat Alternatives", "meatalt", "Veg chicken, veg mutton, veg liver"},
                {"Frozen Seafood Alternatives", "seafoodalt", "Veg fish, veg prawn, veg anchovies, fish balls"},
                {"Burger Patties and Snacks", "snacks", "Burger patties and frozen snacks"},
                {"Other Products", "other", "Other frozen and chilled products"}};
        if (categories.count() == 0) {
            for (String[] c : cats) {
                Category cat = new Category();
                cat.setName(c[0]); cat.setImageKey(c[1]); cat.setDescription(c[2]);
                categories.save(cat);
            }
        }
        settings.ensureDefaults();
        if (users.countByRole_Name(RoleName.ADMIN) == 0) {
            User admin = user("admin", "FrostGuard Administrator", RoleName.ADMIN, "Admin@123", false);
            admin.setProtectedAccount(true);
            admin.setMustChangePassword(true);
            users.save(admin);
            log.info("Protected admin account created: admin / Admin@123 (change it after first login)");
        }
    }

    private User user(String username, String name, RoleName role, String password, boolean demoFlag) {
        User x = new User();
        x.setUsername(username);
        x.setFullName(name);
        x.setRole(roles.findByName(role).orElseThrow());
        x.setPasswordHash(encoder.encode(password));
        x.setActive(true);
        x.setMustChangePassword(true);
        x.setSetupCompleted(role != RoleName.OWNER || demoFlag);
        x.setDemo(demoFlag);
        return users.save(x);
    }
}
