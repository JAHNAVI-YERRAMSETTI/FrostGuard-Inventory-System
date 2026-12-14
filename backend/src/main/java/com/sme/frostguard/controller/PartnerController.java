package com.sme.frostguard.controller;

import com.sme.frostguard.util.Access;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;

import com.sme.frostguard.dto.CatalogDtos.*;
import com.sme.frostguard.model.*;
import com.sme.frostguard.repository.*;
import com.sme.frostguard.service.CatalogService;
import java.math.BigDecimal;

/** Customers and suppliers with their transaction history profiles. */
@RestController
@RequestMapping("/api")
public class PartnerController {
    private final CatalogService catalog;
    private final SupplyItemRepository supplyItems;
    private final StockReturnRepository returns;
    private final PurchaseRepository purchases;
    private final BatchRepository batches;

    public PartnerController(CatalogService catalog, SupplyItemRepository supplyItems, StockReturnRepository returns, PurchaseRepository purchases, BatchRepository batches) {
        this.catalog = catalog; this.supplyItems = supplyItems; this.returns = returns; this.purchases = purchases; this.batches = batches;
    }

    @PreAuthorize(Access.CUSTOMER_VIEW) @GetMapping("/customers") public List<Customer> customers() { return catalog.listCustomers(); }
    @PreAuthorize(Access.OWNER) @PostMapping("/customers") public ResponseEntity<Customer> createCustomer(@Valid @RequestBody CustomerRequest r) { return ResponseEntity.status(HttpStatus.CREATED).body(catalog.saveCustomer(null, r)); }
    @PreAuthorize(Access.OWNER) @PutMapping("/customers/{id}") public Customer updateCustomer(@PathVariable Long id, @Valid @RequestBody CustomerRequest r) { return catalog.saveCustomer(id, r); }
    @PreAuthorize(Access.OWNER) @PatchMapping("/customers/{id}/active") public Customer customerActive(@PathVariable Long id, @RequestParam boolean value) { return catalog.setCustomerActive(id, value); }

    @PreAuthorize(Access.CUSTOMER_VIEW)
    @GetMapping("/customers/{id}/profile")
    public Map<String, Object> customerProfile(@PathVariable Long id) {
        Customer c = catalog.customer(id);
        List<SupplyItem> items = supplyItems.findByCustomer(id);
        List<StockReturn> rets = returns.findByCustomer_IdOrderByReturnDateDesc(id);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("customer", c);
        m.put("supplies", items.stream().map(i -> {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("supplyItemId", i.getId()); r.put("supplyId", i.getSupply().getId()); r.put("date", i.getSupply().getSupplyDate());
            r.put("product", i.getProduct().getName()); r.put("batch", i.getBatch().getBatchNumber()); r.put("batchId", i.getBatch().getId());
            r.put("quantity", i.getQuantity()); Long ret = returns.sumReturnedForSupplyItem(i.getId()); r.put("returned", ret == null ? 0 : ret); r.put("price", i.getSellingPrice()); r.put("value", i.getLineTotal());
            r.put("reference", i.getSupply().getReference());
            return r;
        }).toList());
        m.put("returns", rets);
        m.put("totalQuantity", items.stream().mapToInt(SupplyItem::getQuantity).sum());
        m.put("totalValue", items.stream().map(SupplyItem::getLineTotal).reduce(BigDecimal.ZERO, BigDecimal::add));
        m.put("supplyCount", items.stream().map(i -> i.getSupply().getId()).distinct().count());
        m.put("returnedQuantity", rets.stream().filter(r -> r.getStatus() != com.sme.frostguard.model.Enums.ReturnStatus.REJECTED).mapToInt(StockReturn::getQuantity).sum());
        return m;
    }

    @PreAuthorize(Access.SUPPLIER_VIEW) @GetMapping("/suppliers") public List<Supplier> suppliers() { return catalog.listSuppliers(); }
    @PreAuthorize(Access.OWNER) @PostMapping("/suppliers") public ResponseEntity<Supplier> createSupplier(@Valid @RequestBody SupplierRequest r) { return ResponseEntity.status(HttpStatus.CREATED).body(catalog.saveSupplier(null, r)); }
    @PreAuthorize(Access.OWNER) @PutMapping("/suppliers/{id}") public Supplier updateSupplier(@PathVariable Long id, @Valid @RequestBody SupplierRequest r) { return catalog.saveSupplier(id, r); }
    @PreAuthorize(Access.OWNER) @PatchMapping("/suppliers/{id}/active") public Supplier supplierActive(@PathVariable Long id, @RequestParam boolean value) { return catalog.setSupplierActive(id, value); }

    @PreAuthorize(Access.SUPPLIER_VIEW)
    @GetMapping("/suppliers/{id}/profile")
    public Map<String, Object> supplierProfile(@PathVariable Long id) {
        Supplier s = catalog.supplier(id);
        List<Purchase> ps = purchases.findBySupplier_IdOrderByPurchaseDateDesc(id);
        List<Batch> bs = batches.findBySupplier_IdOrderByReceivedDateDesc(id);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("supplier", s);
        m.put("purchases", ps);
        m.put("batches", bs);
        m.put("returns", returns.findBySupplier_IdOrderByReturnDateDesc(id));
        m.put("purchaseCount", ps.stream().filter(p -> p.getStatus() == Enums.TxnStatus.COMPLETED).count());
        m.put("totalValue", ps.stream().filter(p -> p.getStatus() == Enums.TxnStatus.COMPLETED).map(Purchase::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add));
        m.put("lastDelivery", ps.isEmpty() ? null : ps.get(0).getPurchaseDate());
        return m;
    }
}
