package com.sme.frostguard.controller;

import com.sme.frostguard.util.Access;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;

import com.sme.frostguard.dto.StockDtos.*;
import com.sme.frostguard.model.*;
import com.sme.frostguard.security.SecurityUtils;
import com.sme.frostguard.service.*;

/** Stock-in and customer supplies (stock-out). */
@RestController
@RequestMapping("/api/stock")
public class StockController {
    private final InventoryService inventory;
    private final PurchaseService purchases;
    public StockController(InventoryService inventory, PurchaseService purchases) { this.inventory = inventory; this.purchases = purchases; }

    @PreAuthorize(Access.STOCK_IN) @PostMapping("/in")
    public ResponseEntity<BatchDto> stockIn(@Valid @RequestBody StockInRequest r) { return ResponseEntity.status(HttpStatus.CREATED).body(inventory.stockIn(r, purchases)); }

    @PreAuthorize(Access.STOCK_OUT) @PostMapping("/supplies")
    public ResponseEntity<Supply> supply(@Valid @RequestBody SupplyRequest r) { return ResponseEntity.status(HttpStatus.CREATED).body(inventory.createSupply(r)); }

    @PreAuthorize(Access.OWNER_OR_ADMIN + " or hasAuthority('PERM_STOCK_OUT')") @GetMapping("/supplies")
    public List<Supply> supplies(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                 @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        var me = SecurityUtils.current();
        List<Supply> list = inventory.listSupplies(from, to);
        if (me.isStaff()) return list.stream().filter(s -> s.getCreatedBy() != null && s.getCreatedBy().getId().equals(me.getId())).toList();
        return list;
    }

    @PreAuthorize(Access.OWNER_OR_ADMIN + " or hasAuthority('PERM_STOCK_OUT')") @GetMapping("/supplies/{id}")
    public Supply supplyOne(@PathVariable Long id) { return inventory.supply(id); }

    @PreAuthorize(Access.OWNER) @PostMapping("/supplies/{id}/cancel")
    public Supply cancel(@PathVariable Long id, @Valid @RequestBody ReasonRequest r) { return inventory.cancelSupply(id, r.reason()); }
}
