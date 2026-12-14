package com.sme.frostguard.controller;

import com.sme.frostguard.util.Access;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;

import com.sme.frostguard.dto.OpsDtos.*;
import com.sme.frostguard.model.StockAudit;
import com.sme.frostguard.service.AuditService;

@RestController
@RequestMapping("/api/audits")
public class AuditController {
    private final AuditService audits;
    public AuditController(AuditService audits) { this.audits = audits; }

    @PreAuthorize(Access.OWNER_OR_ADMIN) @GetMapping public List<StockAudit> list() { return audits.list(); }
    @PreAuthorize(Access.OWNER_OR_ADMIN) @GetMapping("/{id}") public StockAudit get(@PathVariable Long id) { return audits.get(id); }
    @PreAuthorize(Access.OWNER) @PostMapping public ResponseEntity<StockAudit> create(@Valid @RequestBody AuditCreateRequest r) { return ResponseEntity.status(HttpStatus.CREATED).body(audits.create(r)); }
    @PreAuthorize(Access.OWNER) @PutMapping("/{id}/counts") public StockAudit counts(@PathVariable Long id, @Valid @RequestBody AuditCountRequest r) { return audits.saveCounts(id, r.items()); }
    @PreAuthorize(Access.OWNER) @PostMapping("/{id}/complete") public StockAudit complete(@PathVariable Long id) { return audits.complete(id); }
    @PreAuthorize(Access.OWNER) @PostMapping("/{id}/cancel") public StockAudit cancel(@PathVariable Long id) { return audits.cancel(id); }
}
