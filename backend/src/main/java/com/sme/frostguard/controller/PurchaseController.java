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
import com.sme.frostguard.model.Purchase;
import com.sme.frostguard.service.PurchaseService;

@RestController
@RequestMapping("/api/purchases")
public class PurchaseController {
    private final PurchaseService purchases;
    public PurchaseController(PurchaseService purchases) { this.purchases = purchases; }

    @PreAuthorize(Access.OWNER_OR_ADMIN) @GetMapping
    public List<Purchase> list(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                               @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) { return purchases.list(from, to); }
    @PreAuthorize(Access.OWNER_OR_ADMIN) @GetMapping("/{id}") public Purchase get(@PathVariable Long id) { return purchases.get(id); }
    @PreAuthorize(Access.OWNER) @PostMapping public ResponseEntity<Purchase> create(@Valid @RequestBody PurchaseRequest r) { return ResponseEntity.status(HttpStatus.CREATED).body(purchases.create(r)); }
    @PreAuthorize(Access.OWNER) @PostMapping("/{id}/cancel") public Purchase cancel(@PathVariable Long id, @Valid @RequestBody ReasonRequest r) { return purchases.cancel(id, r.reason()); }
}
