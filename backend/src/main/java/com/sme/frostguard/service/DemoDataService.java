package com.sme.frostguard.service;

import com.sme.frostguard.dto.OpsDtos.*;
import com.sme.frostguard.dto.StockDtos.*;
import com.sme.frostguard.exception.BusinessException;
import com.sme.frostguard.model.*;
import com.sme.frostguard.repository.*;
import com.sme.frostguard.security.UserPrincipal;
import jakarta.persistence.EntityManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Small, clearly labelled DEMO DATA set for development/testing (every row has demo = true and is marked "DEMO DATA").
 * The Owner or Admin can remove it before real business use.
 */
@Service
public class DemoDataService {
    public static final String LABEL = "DEMO DATA – sample record for testing";

    private final EntityManager em;
    private final ProductRepository products;
    private final CategoryRepository categories;
    private final UnitRepository units;
    private final SupplierRepository suppliers;
    private final CustomerRepository customers;
    private final StorageLocationRepository locations;
    private final UserRepository users;
    private final PurchaseService purchases;
    private final InventoryService inventory;
    private final WastageService wastage;
    private final ReturnService returns;
    private final OperationsService ops;
    private final ActivityService activity;
    private final NotificationService notifications;

    public DemoDataService(EntityManager em, ProductRepository products, CategoryRepository categories, UnitRepository units,
                           SupplierRepository suppliers, CustomerRepository customers, StorageLocationRepository locations, UserRepository users,
                           PurchaseService purchases, InventoryService inventory, WastageService wastage, ReturnService returns,
                           OperationsService ops, ActivityService activity, NotificationService notifications) {
        this.em = em; this.products = products; this.categories = categories; this.units = units; this.suppliers = suppliers;
        this.customers = customers; this.locations = locations; this.users = users; this.purchases = purchases; this.inventory = inventory;
        this.wastage = wastage; this.returns = returns; this.ops = ops; this.activity = activity; this.notifications = notifications;
    }

    public boolean hasDemoData() {
        return em.createQuery("select count(p) from Product p where p.demo = true", Long.class).getSingleResult() > 0
                || em.createQuery("select count(c) from Customer c where c.demo = true", Long.class).getSingleResult() > 0;
    }

    @Transactional
    public void seed(User owner, User staff) {
        Authentication prev = SecurityContextHolder.getContext().getAuthentication();
        try {
            runAs(owner);
            LocalDate t = LocalDate.now();

            StorageLocation f1 = loc("Freezer 1 - Ice Cream", "FREEZER", "Ice cream cartons", -25, -18);
            StorageLocation f2 = loc("Freezer 2 - Paneer and Cheese", "CHILLER", "Paneer, cheese and curd", 0, 5);
            StorageLocation f3 = loc("Freezer 3 - Frozen Snacks", "FREEZER", "Veg meat alternatives, patties and snacks", -22, -15);

            Supplier vadilal = sup("Vadilal International Ltd.", "Regional Sales Office", "Ice creams", "30 days credit");
            Supplier samsara = sup("Samsara Plant Based Foods", "Distributor Desk", "Plant-based and frozen vegetarian products", "15 days credit");

            Customer c1 = cust("Sri Sai Supermarket", "SUPERMARKET", "Danavaipeta, Rajahmundry");
            Customer c2 = cust("Hotel Anand Regency", "HOTEL", "Jampet, Rajahmundry");
            Customer c3 = cust("Godavari Cafe & Restaurant", "RESTAURANT", "Kotipalli Bus Stand, Rajahmundry");
            Customer c4 = cust("Lakshmi General Stores", "SHOP", "Dowleswaram");

            Unit carton = units.findByNameIgnoreCase("Carton").orElseThrow();
            Unit box = units.findByNameIgnoreCase("Box").orElseThrow();
            Unit pack = units.findByNameIgnoreCase("Pack").orElseThrow();

            Map<String, Product> p = new LinkedHashMap<>();
            p.put("IC", prod("DEMO-IC-01", "Vadilal Ice Cream (Assorted Family Packs)", "Ice Cream", "Vadilal", carton, 300, 400, 20));
            p.put("PN", prod("DEMO-PN-01", "Fresh Paneer 1 kg", "Paneer and Cheese", "Generic", box, 280, 340, 10));
            p.put("CD", prod("DEMO-CD-01", "Curd 5 kg Bucket", "Curd", "Generic", pack, 180, 230, 10));
            p.put("SC", prod("DEMO-SC-01", "Samsara Soy Cutlet", "Plant-Based Products", "Samsara", carton, 420, 520, 8));
            p.put("SB", prod("DEMO-SB-01", "Samsara Soy Ball", "Plant-Based Products", "Samsara", carton, 400, 500, 8));
            p.put("VN", prod("DEMO-VN-01", "Veg Nuggets", "Frozen Vegetarian Products", "Samsara", carton, 300, 400, 20));
            p.put("VC", prod("DEMO-VC-01", "Veg Chicken", "Frozen Meat Alternatives", "Samsara", carton, 450, 560, 10));
            p.put("VM", prod("DEMO-VM-01", "Veg Mutton", "Frozen Meat Alternatives", "Samsara", carton, 480, 600, 10));
            p.put("VL", prod("DEMO-VL-01", "Veg Liver", "Frozen Meat Alternatives", "Samsara", carton, 430, 540, 5));
            p.put("VE", prod("DEMO-VE-01", "Veg Egg", "Frozen Vegetarian Products", "Samsara", carton, 350, 440, 5));
            p.put("VF", prod("DEMO-VF-01", "Veg Fish", "Frozen Seafood Alternatives", "Samsara", carton, 460, 580, 8));
            p.put("VP", prod("DEMO-VP-01", "Veg Prawn", "Frozen Seafood Alternatives", "Samsara", carton, 520, 650, 6));
            p.put("VA", prod("DEMO-VA-01", "Veg Anchovies", "Frozen Seafood Alternatives", "Samsara", carton, 500, 620, 5));
            p.put("CP", prod("DEMO-CP-01", "Chicken Burger Patty (Veg)", "Burger Patties and Snacks", "Samsara", carton, 380, 480, 10));
            p.put("MP", prod("DEMO-MP-01", "Mutton Burger Patty (Veg)", "Burger Patties and Snacks", "Samsara", carton, 400, 500, 10));
            p.put("FB", prod("DEMO-FB-01", "Fish Ball (Veg)", "Frozen Seafood Alternatives", "Samsara", carton, 360, 460, 10));

            // purchases (received in the past) – expiry spread to show every risk level
            purchase(vadilal, "DEMO-INV-V101", t.minusDays(40), List.of(
                    item(p.get("IC"), "IC2601", 60, 300, t.minusDays(50), t.plusDays(120), f1),
                    item(p.get("IC"), "IC2602", 25, 300, t.minusDays(45), t.plusDays(12), f1)));
            purchase(samsara, "DEMO-INV-S201", t.minusDays(30), List.of(
                    item(p.get("VN"), "B001", 50, 300, t.minusDays(60), t.plusDays(5), f3),
                    item(p.get("VN"), "B002", 30, 300, t.minusDays(35), t.plusDays(40), f3),
                    item(p.get("VC"), "VC101", 20, 450, t.minusDays(40), t.plusDays(60), f3),
                    item(p.get("VM"), "VM101", 12, 480, t.minusDays(40), t.plusDays(15), f3),
                    item(p.get("VL"), "VL101", 6, 430, t.minusDays(80), t.minusDays(2), f3),
                    item(p.get("SC"), "SC101", 15, 420, t.minusDays(40), t.plusDays(90), f3),
                    item(p.get("SB"), "SB101", 7, 400, t.minusDays(40), t.plusDays(25), f3)));
            purchase(samsara, "DEMO-INV-S202", t.minusDays(12), List.of(
                    item(p.get("VF"), "VF101", 18, 460, t.minusDays(15), t.plusDays(75), f3),
                    item(p.get("VP"), "VP101", 10, 520, t.minusDays(15), t.plusDays(28), f3),
                    item(p.get("CP"), "CP101", 25, 380, t.minusDays(15), t.plusDays(55), f3),
                    item(p.get("MP"), "MP101", 6, 400, t.minusDays(15), t.plusDays(55), f3),
                    item(p.get("FB"), "FB101", 22, 360, t.minusDays(15), t.plusDays(9), f3),
                    item(p.get("VE"), "VE101", 9, 350, t.minusDays(15), t.plusDays(33), f3)));
            // opening stock without supplier (dairy)
            inventory.receive(p.get("PN"), "PN301", null, t.minusDays(2), t.minusDays(1), t.plusDays(6), 14, new BigDecimal("280"), f2, null, LABEL, "OPENING", null, "Opening stock (demo)");
            inventory.receive(p.get("CD"), "CD301", null, t.minusDays(1), t.minusDays(1), t.plusDays(10), 8, new BigDecimal("180"), f2, null, LABEL, "OPENING", null, "Opening stock (demo)");

            // supplies over the last days (FEFO)
            supply(c1, t.minusDays(9), "DEMO-DC-001", Map.of(p.get("IC"), 10, p.get("VN"), 5));
            supply(c2, t.minusDays(6), "DEMO-DC-002", Map.of(p.get("VC"), 6, p.get("CP"), 8, p.get("VN"), 10));
            supply(c3, t.minusDays(4), "DEMO-DC-003", Map.of(p.get("FB"), 7, p.get("VF"), 4, p.get("IC"), 8));
            supply(c4, t.minusDays(2), "DEMO-DC-004", Map.of(p.get("IC"), 12, p.get("SB"), 3));
            Supply last = supply(c1, t.minusDays(1), "DEMO-DC-005", Map.of(p.get("VN"), 6, p.get("PN"), 4, p.get("CD"), 3));

            // wastage: approved (owner) + pending (staff)
            Batch vnB001 = batchOf(p.get("VN"), "B001");
            wastage.report(new WastageRequest(vnB001.getId(), 5, "DAMAGED_PACKAGING", t.minusDays(3), "Cartons crushed during unloading. " + LABEL));
            runAs(staff);
            wastage.report(new WastageRequest(batchOf(p.get("VL"), "VL101").getId(), 6, "EXPIRED", t, "Expired stock found during freezer check. " + LABEL));
            SupplyItem si = last.getItems().stream().filter(i -> i.getProduct().getId().equals(p.get("PN").getId())).findFirst().orElseThrow();
            returns.record(new ReturnRequest("CUSTOMER", c1.getId(), null, si.getId(), si.getBatch().getId(), 1, t, "Packet seal broken – customer return. " + LABEL));
            ops.recordTemperature(new TemperatureRequest(f1.getId(), new BigDecimal("-20.5"), LocalDateTime.now().minusHours(20), LABEL));
            ops.recordTemperature(new TemperatureRequest(f3.getId(), new BigDecimal("-18.0"), LocalDateTime.now().minusHours(20), LABEL));
            ops.recordTemperature(new TemperatureRequest(f2.getId(), new BigDecimal("3.5"), LocalDateTime.now().minusHours(6), LABEL));
            ops.recordTemperature(new TemperatureRequest(f3.getId(), new BigDecimal("-11.0"), LocalDateTime.now().minusHours(3), "Door left open after loading. " + LABEL));
            runAs(owner);
            ops.saveExpense(null, new ExpenseRequest("ELECTRICITY", new BigDecimal("6500"), t.minusDays(5), "Freezer electricity bill. " + LABEL));
            ops.saveExpense(null, new ExpenseRequest("TRANSPORT", new BigDecimal("2400"), t.minusDays(3), "Delivery van fuel. " + LABEL));
            ops.saveExpense(null, new ExpenseRequest("SALARY", new BigDecimal("12000"), t.minusDays(1), "Helper wages. " + LABEL));

            em.flush();
            // mark every row created above as demo and back-date movements to their business dates for realistic charts
            for (String q : List.of("update StockMovement m set m.demo = true",
                    "update Supply s set s.demo = true", "update Purchase p set p.demo = true", "update Wastage w set w.demo = true",
                    "update StockReturn r set r.demo = true", "update TemperatureLog t set t.demo = true", "update Expense e set e.demo = true",
                    "update Batch b set b.demo = true", "update StockTransfer x set x.demo = true")) em.createQuery(q).executeUpdate();
            em.createNativeQuery("update stock_movements m join purchases p on m.reference_type = 'PURCHASE' and m.reference_id = p.id set m.created_at = timestamp(p.purchase_date, '10:30:00')").executeUpdate();
            em.createNativeQuery("update stock_movements m join batches b on m.batch_id = b.id set m.created_at = timestamp(b.received_date, '09:15:00') where m.reference_type = 'OPENING'").executeUpdate();
            em.createNativeQuery("update stock_movements m join supplies s on m.reference_type = 'SUPPLY' and m.reference_id = s.id set m.created_at = timestamp(s.supply_date, '15:00:00')").executeUpdate();
            em.createNativeQuery("update stock_movements m join wastage w on m.reference_type = 'WASTAGE' and m.reference_id = w.id set m.created_at = timestamp(w.wastage_date, '17:45:00')").executeUpdate();
            activity.log("DEMO_DATA_SEEDED", "System", "Sample DEMO DATA created for testing");
        } finally {
            SecurityContextHolder.getContext().setAuthentication(prev);
        }
    }

    /** Removes every DEMO DATA record. Refuses if real records were created on top of demo records. */
    @Transactional
    public Map<String, Object> purge() {
        String[][] guards = {
                {"select count(i) from SupplyItem i where i.supply.demo = false and i.batch.demo = true", "real supplies use demo batches"},
                {"select count(i) from PurchaseItem i where i.purchase.demo = false and i.batch.demo = true", "real purchases use demo batches"},
                {"select count(s) from Supply s where s.demo = false and s.customer.demo = true", "real supplies were made to demo customers"},
                {"select count(p) from Purchase p where p.demo = false and p.supplier.demo = true", "real purchases use demo suppliers"},
                {"select count(b) from Batch b where b.demo = false and (b.product.demo = true or b.location.demo = true)", "real batches use demo products or freezers"},
                {"select count(b) from Batch b where b.demo = false and b.supplier.demo = true", "real batches use demo suppliers"},
                {"select count(w) from Wastage w where w.demo = false and w.batch.demo = true", "real wastage records use demo batches"},
                {"select count(t) from TemperatureLog t where t.demo = false and t.location.demo = true", "real temperature readings use demo freezers"}};
        for (String[] g : guards) {
            if (em.createQuery(g[0], Long.class).getSingleResult() > 0)
                throw new BusinessException("Demo data cannot be removed automatically because " + g[1] + ". Please contact the administrator.");
        }
        Map<String, Object> counts = new LinkedHashMap<>();
        String[][] deletes = {
                {"auditItems", "delete from StockAuditItem i where i.batch.id in (select b.id from Batch b where b.demo = true)"},
                {"returns", "delete from StockReturn r where r.demo = true or r.batch.id in (select b.id from Batch b where b.demo = true)"},
                {"transfers", "delete from StockTransfer t where t.demo = true or t.sourceBatch.id in (select b.id from Batch b where b.demo = true)"},
                {"wastage", "delete from Wastage w where w.demo = true"},
                {"movements", "delete from StockMovement m where m.demo = true or m.batch.id in (select b.id from Batch b where b.demo = true)"},
                {"supplyItems", "delete from SupplyItem i where i.supply.id in (select s.id from Supply s where s.demo = true)"},
                {"supplies", "delete from Supply s where s.demo = true"},
                {"purchaseItems", "delete from PurchaseItem i where i.purchase.id in (select p.id from Purchase p where p.demo = true)"},
                {"purchases", "delete from Purchase p where p.demo = true"},
                {"temperatureLogs", "delete from TemperatureLog t where t.demo = true"},
                {"expenses", "delete from Expense e where e.demo = true"},
                {"batches", "delete from Batch b where b.demo = true"},
                {"products", "delete from Product p where p.demo = true"},
                {"customers", "delete from Customer c where c.demo = true"},
                {"suppliers", "delete from Supplier s where s.demo = true"},
                {"locations", "delete from StorageLocation l where l.demo = true"},
                {"notifications", "delete from Notification n where n.audience = 'OWNER'"}};
        for (String[] d : deletes) counts.put(d[0], em.createQuery(d[1]).executeUpdate());
        em.createQuery("delete from StockAudit a where a.items is empty").executeUpdate();
        activity.log("DEMO_DATA_REMOVED", "System", "Removed DEMO DATA " + counts);
        return counts;
    }

    // ---------------- helpers ----------------

    private void runAs(User u) {
        UserPrincipal p = new UserPrincipal(u);
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(p, null, p.getAuthorities()));
    }

    private StorageLocation loc(String name, String type, String desc, int min, int max) {
        return locations.findByNameIgnoreCase(name).orElseGet(() -> {
            StorageLocation l = new StorageLocation();
            l.setName(name); l.setType(type); l.setDescription(desc + ". " + LABEL);
            l.setMinTemp(BigDecimal.valueOf(min)); l.setMaxTemp(BigDecimal.valueOf(max)); l.setCapacity(200); l.setDemo(true);
            return locations.save(l);
        });
    }

    private Supplier sup(String name, String contact, String products, String terms) {
        Supplier s = new Supplier();
        s.setName(name); s.setContactPerson(contact); s.setPhone("90000 00000"); s.setProductsSupplied(products);
        s.setPaymentTerms(terms); s.setRemarks(LABEL); s.setDemo(true);
        return suppliers.save(s);
    }

    private Customer cust(String name, String type, String location) {
        Customer c = new Customer();
        c.setBusinessName(name); c.setCustomerType(type); c.setLocation(location); c.setAddress(location);
        c.setContactPerson("Manager"); c.setPhone("90000 11111"); c.setRemarks(LABEL); c.setDemo(true);
        return customers.save(c);
    }

    private Product prod(String code, String name, String cat, String brand, Unit unit, int buy, int sell, int min) {
        Product p = new Product();
        p.setCode(code); p.setName(name); p.setCategory(categories.findByNameIgnoreCase(cat).orElseThrow()); p.setBrand(brand);
        p.setUnit(unit); p.setPurchasePrice(BigDecimal.valueOf(buy)); p.setSellingPrice(BigDecimal.valueOf(sell)); p.setMinStock(min);
        p.setDescription(LABEL); p.setDemo(true);
        return products.save(p);
    }

    private PurchaseItemRequest item(Product p, String batch, int qty, int cost, LocalDate mfg, LocalDate exp, StorageLocation l) {
        return new PurchaseItemRequest(p.getId(), batch, qty, BigDecimal.valueOf(cost), mfg, exp, l.getId());
    }

    private void purchase(Supplier s, String inv, LocalDate date, List<PurchaseItemRequest> items) {
        purchases.create(new PurchaseRequest(s.getId(), inv, date, LABEL, items));
    }

    private Supply supply(Customer c, LocalDate date, String ref, Map<Product, Integer> items) {
        List<SupplyItemRequest> list = items.entrySet().stream().map(e -> new SupplyItemRequest(e.getKey().getId(), e.getValue(), null, null)).toList();
        return inventory.createSupply(new SupplyRequest(c.getId(), date, ref, LABEL, list));
    }

    private Batch batchOf(Product p, String number) {
        return em.createQuery("select b from Batch b where b.product.id = :p and b.batchNumber = :n", Batch.class)
                .setParameter("p", p.getId()).setParameter("n", number).getResultList().get(0);
    }
}
