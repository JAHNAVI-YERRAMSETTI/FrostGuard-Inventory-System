package com.sme.frostguard.controller;

import com.sme.frostguard.util.Access;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;

import com.sme.frostguard.service.*;
import com.sme.frostguard.service.ReportService.*;
import java.time.format.DateTimeFormatter;

@RestController
@RequestMapping("/api/reports")
public class ReportController {
    private final ReportService reports;
    private final ExportService export;
    public ReportController(ReportService reports, ExportService export) { this.reports = reports; this.export = export; }

    @PreAuthorize(Access.REPORT_VIEW) @GetMapping public List<ReportDef> list() { return reports.available(); }

    @PreAuthorize(Access.REPORT_VIEW)
    @GetMapping("/{key}")
    public ResponseEntity<?> report(@PathVariable String key, @RequestParam(defaultValue = "json") String format,
                                    @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                    @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                    @RequestParam(required = false) Long productId, @RequestParam(required = false) Long categoryId,
                                    @RequestParam(required = false) Long supplierId, @RequestParam(required = false) Long customerId,
                                    @RequestParam(required = false) Long locationId) {
        ReportData d = reports.build(key, new Filters(from, to, productId, categoryId, supplierId, customerId, locationId));
        String base = "FrostGuard_" + key + "_" + DateTimeFormatter.ofPattern("yyyyMMdd_HHmm").format(d.generatedAt());
        return switch (format.toLowerCase()) {
            case "pdf" -> file(export.pdf(d), base + ".pdf", MediaType.APPLICATION_PDF);
            case "xlsx", "excel" -> file(export.excel(d), base + ".xlsx", MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
            default -> ResponseEntity.ok(d);
        };
    }

    private ResponseEntity<byte[]> file(byte[] bytes, String name, MediaType type) {
        return ResponseEntity.ok().contentType(type)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(name).build().toString())
                .body(bytes);
    }
}
