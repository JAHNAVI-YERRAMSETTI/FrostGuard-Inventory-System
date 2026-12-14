package com.sme.frostguard.service;

import com.sme.frostguard.dto.CatalogDtos.*;
import com.sme.frostguard.exception.BusinessException;
import com.sme.frostguard.exception.NotFoundException;
import com.sme.frostguard.model.*;
import com.sme.frostguard.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.*;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Master data: categories, units, products, suppliers, customers and storage locations. */
@Service
public class CatalogService {
    private static final Set<String> IMAGE_TYPES = Set.of("image/jpeg", "image/png", "image/webp", "image/gif");

    private final CategoryRepository categories;
    private final UnitRepository units;
    private final ProductRepository products;
    private final SupplierRepository suppliers;
    private final CustomerRepository customers;
    private final StorageLocationRepository locations;
    private final BatchRepository batches;
    private final PurchaseItemRepository purchaseItems;
    private final SupplyItemRepository supplyItems;
    private final StockMovementRepository movements;
    private final WastageRepository wastage;
    private final ActivityService activity;
    private final Path uploadDir;

    public CatalogService(CategoryRepository categories, UnitRepository units, ProductRepository products, SupplierRepository suppliers,
                          CustomerRepository customers, StorageLocationRepository locations, BatchRepository batches,
                          PurchaseItemRepository purchaseItems, SupplyItemRepository supplyItems, StockMovementRepository movements,
                          WastageRepository wastage, ActivityService activity, @Value("${frostguard.upload-dir}") String uploadDir) {
        this.categories = categories; this.units = units; this.products = products; this.suppliers = suppliers;
        this.customers = customers; this.locations = locations; this.batches = batches; this.purchaseItems = purchaseItems;
        this.supplyItems = supplyItems; this.movements = movements; this.wastage = wastage; this.activity = activity;
        this.uploadDir = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    // ---------------- categories ----------------
    public List<Category> listCategories() { return categories.findAllByOrderByNameAsc(); }

    @Transactional
    public Category saveCategory(Long id, CategoryRequest r) {
        Category c = id == null ? new Category() : category(id);
        categories.findByNameIgnoreCase(r.name().trim()).filter(o -> !o.getId().equals(c.getId()))
                .ifPresent(o -> { throw new BusinessException("A category named '" + r.name() + "' already exists"); });
        c.setName(r.name().trim());
        c.setDescription(r.description());
        c.setImageKey(r.imageKey() == null || r.imageKey().isBlank() ? "other" : r.imageKey());
        if (r.active() != null) c.setActive(r.active());
        Category saved = categories.save(c);
        activity.log(id == null ? "CATEGORY_CREATED" : "CATEGORY_UPDATED", "Categories", saved.getName());
        return saved;
    }

    @Transactional
    public void deleteCategory(Long id) {
        Category c = category(id);
        if (products.countByCategory_Id(id) > 0) throw new BusinessException("This category has products. Move them or deactivate the category instead.");
        categories.delete(c);
        activity.log("CATEGORY_DELETED", "Categories", c.getName());
    }

    public Category category(Long id) { return categories.findById(id).orElseThrow(() -> NotFoundException.of("Category", id)); }

    // ---------------- units ----------------
    public List<Unit> listUnits() { return units.findAll(); }

    @Transactional
    public Unit saveUnit(Long id, UnitRequest r) {
        Unit u = id == null ? new Unit() : units.findById(id).orElseThrow(() -> NotFoundException.of("Unit", id));
        units.findByNameIgnoreCase(r.name().trim()).filter(o -> !o.getId().equals(u.getId()))
                .ifPresent(o -> { throw new BusinessException("Unit already exists"); });
        u.setName(r.name().trim());
        u.setAbbreviation(r.abbreviation().trim());
        activity.log("UNIT_SAVED", "Products", u.getName());
        return units.save(u);
    }

    // ---------------- products ----------------
    public List<Product> listProducts() { return products.findAllByOrderByNameAsc(); }
    public List<String> brands() { return products.findBrands(); }
    public Product product(Long id) { return products.findById(id).orElseThrow(() -> NotFoundException.of("Product", id)); }

    @Transactional
    public Product saveProduct(Long id, ProductRequest r) {
        Product p = id == null ? new Product() : product(id);
        String code = r.code().trim().toUpperCase();
        products.findByCodeIgnoreCase(code).filter(o -> !o.getId().equals(p.getId()))
                .ifPresent(o -> { throw new BusinessException("Product code '" + code + "' is already used by " + o.getName()); });
        if (r.sellingPrice().compareTo(r.purchasePrice()) < 0)
            throw new BusinessException("Selling price is lower than purchase price. Please check the prices.");
        String before = id == null ? null : priceSummary(p);
        p.setCode(code);
        p.setName(r.name().trim());
        p.setCategory(category(r.categoryId()));
        p.setBrand(r.brand() == null ? null : r.brand().trim());
        p.setDescription(r.description());
        p.setUnit(units.findById(r.unitId()).orElseThrow(() -> NotFoundException.of("Unit", r.unitId())));
        p.setPurchasePrice(r.purchasePrice());
        p.setSellingPrice(r.sellingPrice());
        p.setMinStock(r.minStock());
        if (r.active() != null) p.setActive(r.active());
        Product saved = products.save(p);
        activity.log(id == null ? "PRODUCT_CREATED" : "PRODUCT_UPDATED", "Products",
                saved.getCode() + " " + saved.getName() + (before != null && !before.equals(priceSummary(saved)) ? " | " + before + " -> " + priceSummary(saved) : ""));
        return saved;
    }

    private String priceSummary(Product p) {
        return "buy " + p.getPurchasePrice() + ", sell " + p.getSellingPrice() + ", min " + p.getMinStock();
    }

    @Transactional
    public Product setProductActive(Long id, boolean active) {
        Product p = product(id);
        p.setActive(active);
        activity.log(active ? "PRODUCT_ACTIVATED" : "PRODUCT_DEACTIVATED", "Products", p.getCode() + " " + p.getName());
        return p;
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product p = product(id);
        long deps = batches.countByProduct_Id(id) + purchaseItems.countByProduct_Id(id) + supplyItems.countByProduct_Id(id)
                + movements.countByProduct_Id(id) + wastage.countByProduct_Id(id);
        if (deps > 0) throw new BusinessException("This product has stock or transaction history and cannot be deleted. Deactivate it instead.");
        products.delete(p);
        activity.log("PRODUCT_DELETED", "Products", p.getCode() + " " + p.getName());
    }

    @Transactional
    public Product uploadImage(Long id, MultipartFile file) {
        Product p = product(id);
        if (file == null || file.isEmpty()) throw new BusinessException("Please choose an image file");
        if (!IMAGE_TYPES.contains(String.valueOf(file.getContentType()))) throw new BusinessException("Only JPG, PNG, WEBP or GIF images are allowed");
        String ext = switch (String.valueOf(file.getContentType())) {
            case "image/png" -> ".png"; case "image/webp" -> ".webp"; case "image/gif" -> ".gif"; default -> ".jpg";
        };
        try {
            Path dir = uploadDir.resolve("products");
            Files.createDirectories(dir);
            String name = "p" + id + "-" + UUID.randomUUID().toString().substring(0, 8) + ext;
            Files.copy(file.getInputStream(), dir.resolve(name), StandardCopyOption.REPLACE_EXISTING);
            p.setImageUrl("/uploads/products/" + name);
        } catch (IOException e) {
            throw new BusinessException("Could not save the image: " + e.getMessage());
        }
        activity.log("PRODUCT_IMAGE", "Products", "Uploaded image for " + p.getCode());
        return p;
    }

    @Transactional
    public Product removeImage(Long id) {
        Product p = product(id);
        p.setImageUrl(null);
        activity.log("PRODUCT_IMAGE_REMOVED", "Products", p.getCode());
        return p;
    }

    // ---------------- suppliers ----------------
    public List<Supplier> listSuppliers() { return suppliers.findAllByOrderByNameAsc(); }
    public Supplier supplier(Long id) { return suppliers.findById(id).orElseThrow(() -> NotFoundException.of("Supplier", id)); }

    @Transactional
    public Supplier saveSupplier(Long id, SupplierRequest r) {
        Supplier s = id == null ? new Supplier() : supplier(id);
        s.setName(r.name().trim()); s.setContactPerson(r.contactPerson()); s.setPhone(r.phone()); s.setEmail(r.email());
        s.setAddress(r.address()); s.setProductsSupplied(r.productsSupplied()); s.setPaymentTerms(r.paymentTerms()); s.setRemarks(r.remarks());
        if (r.active() != null) s.setActive(r.active());
        Supplier saved = suppliers.save(s);
        activity.log(id == null ? "SUPPLIER_CREATED" : "SUPPLIER_UPDATED", "Suppliers", saved.getName());
        return saved;
    }

    @Transactional
    public Supplier setSupplierActive(Long id, boolean active) {
        Supplier s = supplier(id);
        s.setActive(active);
        activity.log(active ? "SUPPLIER_ACTIVATED" : "SUPPLIER_DEACTIVATED", "Suppliers", s.getName());
        return s;
    }

    // ---------------- customers ----------------
    public List<Customer> listCustomers() { return customers.findAllByOrderByBusinessNameAsc(); }
    public Customer customer(Long id) { return customers.findById(id).orElseThrow(() -> NotFoundException.of("Customer", id)); }

    @Transactional
    public Customer saveCustomer(Long id, CustomerRequest r) {
        Customer c = id == null ? new Customer() : customer(id);
        c.setBusinessName(r.businessName().trim()); c.setContactPerson(r.contactPerson()); c.setPhone(r.phone());
        c.setAddress(r.address()); c.setLocation(r.location());
        c.setCustomerType(r.customerType() == null || r.customerType().isBlank() ? "SHOP" : r.customerType().toUpperCase());
        c.setRemarks(r.remarks());
        if (r.active() != null) c.setActive(r.active());
        Customer saved = customers.save(c);
        activity.log(id == null ? "CUSTOMER_CREATED" : "CUSTOMER_UPDATED", "Customers", saved.getBusinessName());
        return saved;
    }

    @Transactional
    public Customer setCustomerActive(Long id, boolean active) {
        Customer c = customer(id);
        c.setActive(active);
        activity.log(active ? "CUSTOMER_ACTIVATED" : "CUSTOMER_DEACTIVATED", "Customers", c.getBusinessName());
        return c;
    }

    // ---------------- storage locations ----------------
    public List<StorageLocation> listLocations() { return locations.findAllByOrderByNameAsc(); }
    public StorageLocation location(Long id) { return locations.findById(id).orElseThrow(() -> NotFoundException.of("Storage location", id)); }

    @Transactional
    public StorageLocation saveLocation(Long id, LocationRequest r) {
        StorageLocation l = id == null ? new StorageLocation() : location(id);
        locations.findByNameIgnoreCase(r.name().trim()).filter(o -> !o.getId().equals(l.getId()))
                .ifPresent(o -> { throw new BusinessException("A storage location named '" + r.name() + "' already exists"); });
        if (r.minTemp() != null && r.maxTemp() != null && r.minTemp().compareTo(r.maxTemp()) >= 0)
            throw new BusinessException("Minimum temperature must be lower than maximum temperature");
        l.setName(r.name().trim());
        l.setType(r.type() == null || r.type().isBlank() ? "FREEZER" : r.type().toUpperCase());
        l.setDescription(r.description()); l.setCapacity(r.capacity()); l.setMinTemp(r.minTemp()); l.setMaxTemp(r.maxTemp());
        if (r.active() != null) l.setActive(r.active());
        StorageLocation saved = locations.save(l);
        activity.log(id == null ? "LOCATION_CREATED" : "LOCATION_UPDATED", "Storage", saved.getName());
        return saved;
    }

    @Transactional
    public StorageLocation setLocationActive(Long id, boolean active) {
        StorageLocation l = location(id);
        if (!active) {
            boolean hasStock = batches.findByLocation_IdOrderByExpiryDateAsc(id).stream().anyMatch(b -> b.getAvailableQuantity() > 0);
            if (hasStock) throw new BusinessException("This location still holds stock. Transfer the stock before deactivating it.");
        }
        l.setActive(active);
        activity.log(active ? "LOCATION_ACTIVATED" : "LOCATION_DEACTIVATED", "Storage", l.getName());
        return l;
    }

    public static BigDecimal nz(BigDecimal v) { return v == null ? BigDecimal.ZERO : v; }
}
