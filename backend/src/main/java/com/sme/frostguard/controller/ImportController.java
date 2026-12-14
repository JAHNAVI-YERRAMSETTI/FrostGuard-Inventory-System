package com.sme.frostguard.controller;

import com.sme.frostguard.util.Access;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;

import com.sme.frostguard.service.ImportService;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/import")
@PreAuthorize(Access.OWNER)
public class ImportController {
    private final ImportService imports;
    public ImportController(ImportService imports) { this.imports = imports; }

    @GetMapping("/template/{type}")
    public ResponseEntity<byte[]> template(@PathVariable String type) {
        if (!List.of("products", "opening-stock").contains(type)) throw new IllegalArgumentException("Unknown template");
        return ResponseEntity.ok().contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename("FrostGuard_" + type + "_template.xlsx").build().toString())
                .body(imports.template(type));
    }

    @PostMapping(value = "/products", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, Object> products(@RequestParam("file") MultipartFile file) { return imports.importProducts(file); }

    @PostMapping(value = "/opening-stock", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, Object> stock(@RequestParam("file") MultipartFile file) { return imports.importOpeningStock(file); }
}
