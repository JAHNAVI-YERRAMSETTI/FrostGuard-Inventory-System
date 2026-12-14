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
import com.sme.frostguard.model.StockReturn;
import com.sme.frostguard.service.ReturnService;

@RestController
@RequestMapping("/api/returns")
public class ReturnController {
    private final ReturnService returns;
    public ReturnController(ReturnService returns) { this.returns = returns; }

    @PreAuthorize(Access.RETURN_VIEW) @GetMapping public List<StockReturn> list() { return returns.list(); }
    @PreAuthorize(Access.RETURN_RECORD) @PostMapping public ResponseEntity<StockReturn> record(@Valid @RequestBody ReturnRequest r) { return ResponseEntity.status(HttpStatus.CREATED).body(returns.record(r)); }
    @PreAuthorize(Access.OWNER) @PostMapping("/{id}/decision") public StockReturn decide(@PathVariable Long id, @Valid @RequestBody ReturnDecisionRequest r) { return returns.decide(id, r.decision(), r.note()); }
}
