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
import com.sme.frostguard.model.Wastage;
import com.sme.frostguard.service.WastageService;

@RestController
@RequestMapping("/api/wastage")
public class WastageController {
    private final WastageService wastage;
    public WastageController(WastageService wastage) { this.wastage = wastage; }

    @PreAuthorize(Access.WASTAGE_VIEW) @GetMapping public List<Wastage> list() { return wastage.list(); }
    @PreAuthorize(Access.WASTAGE_REPORT) @PostMapping public ResponseEntity<Wastage> report(@Valid @RequestBody WastageRequest r) { return ResponseEntity.status(HttpStatus.CREATED).body(wastage.report(r)); }
    @PreAuthorize(Access.OWNER) @PostMapping("/{id}/approve") public Wastage approve(@PathVariable Long id, @RequestBody(required = false) DecisionRequest r) { return wastage.approve(id, r == null ? null : r.note()); }
    @PreAuthorize(Access.OWNER) @PostMapping("/{id}/reject") public Wastage reject(@PathVariable Long id, @RequestBody(required = false) DecisionRequest r) { return wastage.reject(id, r == null ? null : r.note()); }
}
