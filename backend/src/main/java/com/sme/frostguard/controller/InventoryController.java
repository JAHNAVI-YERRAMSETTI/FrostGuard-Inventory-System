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
import com.sme.frostguard.service.*;

/** Stock views, batches, FEFO, adjustments, reversals and transfers. */
@RestController
@RequestMapping("/api/inventory")
public class InventoryController {
    private final InventoryService inventory;
    public InventoryController(InventoryService inventory) { this.inventory = inventory; }

    @PreAuthorize(Access.STOCK_VIEW) @GetMapping("/stock") public List<ProductStockDto> stock(@RequestParam(defaultValue = "false") boolean includeInactive) { return inventory.productStock(includeInactive); }
    @PreAuthorize(Access.STOCK_VIEW) @GetMapping("/stock/{productId}") public ProductStockDto stockOne(@PathVariable Long productId) { return inventory.productStockOne(productId); }
    @PreAuthorize(Access.STOCK_VIEW) @GetMapping("/low-stock") public List<ProductStockDto> low() { return inventory.lowStock(); }

    @PreAuthorize(Access.BATCH_VIEW) @GetMapping("/batches")
    public List<BatchDto> batches(@RequestParam(required = false) Long productId, @RequestParam(required = false) Long locationId, @RequestParam(defaultValue = "false") boolean includeEmpty) {
        return inventory.listBatches(productId, locationId, includeEmpty);
    }
    @PreAuthorize(Access.BATCH_VIEW) @GetMapping("/batches/{id}") public BatchDto batch(@PathVariable Long id) { return inventory.batchDto(id); }
    @PreAuthorize(Access.BATCH_VIEW + " and (hasRole('OWNER') or hasRole('ADMIN') or hasAuthority('PERM_MOVEMENT_VIEW'))")
    @GetMapping("/batches/{id}/history") public List<StockMovement> history(@PathVariable Long id) { return inventory.batchHistory(id); }
    @PreAuthorize(Access.OWNER) @PutMapping("/batches/{id}") public BatchDto updateBatch(@PathVariable Long id, @Valid @RequestBody BatchUpdateRequest r) { return inventory.updateBatch(id, r); }
    @PreAuthorize(Access.OWNER) @PutMapping("/batches/{id}/location") public BatchDto assign(@PathVariable Long id, @Valid @RequestBody AssignLocationRequest r) { return inventory.assignLocation(id, r.locationId()); }

    @PreAuthorize(Access.STOCK_OUT) @GetMapping("/fefo") public FefoResponse fefo(@RequestParam Long productId, @RequestParam int quantity) { return inventory.fefo(productId, quantity); }
    @PreAuthorize(Access.STOCK_OUT) @GetMapping("/sellable-batches") public List<BatchDto> sellable(@RequestParam Long productId) { return inventory.sellableBatches(productId); }

    @PreAuthorize(Access.MOVEMENT_VIEW) @GetMapping("/movements")
    public List<StockMovement> movements(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                         @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return inventory.listMovements(from, to);
    }
    @PreAuthorize(Access.OWNER) @PostMapping("/movements/{id}/reverse") public StockMovement reverse(@PathVariable Long id, @Valid @RequestBody ReasonRequest r) { return inventory.reverse(id, r.reason()); }
    @PreAuthorize(Access.OWNER) @PostMapping("/adjustments") public StockMovement adjust(@Valid @RequestBody AdjustmentRequest r) { return inventory.adjust(r); }
    @PreAuthorize(Access.OWNER) @PostMapping("/transfers") public StockTransfer transfer(@Valid @RequestBody TransferRequest r) { return inventory.transfer(r); }
    @PreAuthorize(Access.OWNER_OR_ADMIN + " or hasAuthority('PERM_STORAGE_VIEW')") @GetMapping("/transfers") public List<StockTransfer> transfers() { return inventory.listTransfers(); }
}
