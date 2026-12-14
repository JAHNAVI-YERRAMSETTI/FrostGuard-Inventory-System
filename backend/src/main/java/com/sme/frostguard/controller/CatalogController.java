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
import com.sme.frostguard.service.CatalogService;
import org.springframework.web.multipart.MultipartFile;

/** Categories, units and products. */
@RestController
@RequestMapping("/api")
public class CatalogController {
    private final CatalogService catalog;
    public CatalogController(CatalogService catalog) { this.catalog = catalog; }

    @PreAuthorize(Access.PRODUCT_VIEW + " or hasAuthority('PERM_STOCK_IN') or hasAuthority('PERM_STOCK_OUT')")
    @GetMapping("/categories") public List<Category> categories() { return catalog.listCategories(); }
    @PreAuthorize(Access.OWNER) @PostMapping("/categories") public ResponseEntity<Category> createCategory(@Valid @RequestBody CategoryRequest r) { return ResponseEntity.status(HttpStatus.CREATED).body(catalog.saveCategory(null, r)); }
    @PreAuthorize(Access.OWNER) @PutMapping("/categories/{id}") public Category updateCategory(@PathVariable Long id, @Valid @RequestBody CategoryRequest r) { return catalog.saveCategory(id, r); }
    @PreAuthorize(Access.OWNER) @DeleteMapping("/categories/{id}") public ResponseEntity<Void> deleteCategory(@PathVariable Long id) { catalog.deleteCategory(id); return ResponseEntity.noContent().build(); }

    @PreAuthorize(Access.AUTH) @GetMapping("/units") public List<Unit> units() { return catalog.listUnits(); }
    @PreAuthorize(Access.OWNER) @PostMapping("/units") public Unit createUnit(@Valid @RequestBody UnitRequest r) { return catalog.saveUnit(null, r); }

    @PreAuthorize(Access.PRODUCT_VIEW + " or hasAuthority('PERM_STOCK_IN') or hasAuthority('PERM_STOCK_OUT') or hasAuthority('PERM_STOCK_VIEW')")
    @GetMapping("/products") public List<Product> products() { return catalog.listProducts(); }
    @PreAuthorize(Access.PRODUCT_VIEW) @GetMapping("/products/brands") public List<String> brands() { return catalog.brands(); }
    @PreAuthorize(Access.PRODUCT_VIEW) @GetMapping("/products/{id}") public Product product(@PathVariable Long id) { return catalog.product(id); }
    @PreAuthorize(Access.OWNER) @PostMapping("/products") public ResponseEntity<Product> createProduct(@Valid @RequestBody ProductRequest r) { return ResponseEntity.status(HttpStatus.CREATED).body(catalog.saveProduct(null, r)); }
    @PreAuthorize(Access.OWNER) @PutMapping("/products/{id}") public Product updateProduct(@PathVariable Long id, @Valid @RequestBody ProductRequest r) { return catalog.saveProduct(id, r); }
    @PreAuthorize(Access.OWNER) @PatchMapping("/products/{id}/active") public Product productActive(@PathVariable Long id, @RequestParam boolean value) { return catalog.setProductActive(id, value); }
    @PreAuthorize(Access.OWNER) @DeleteMapping("/products/{id}") public ResponseEntity<Void> deleteProduct(@PathVariable Long id) { catalog.deleteProduct(id); return ResponseEntity.noContent().build(); }
    @PreAuthorize(Access.OWNER) @PostMapping(value = "/products/{id}/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Product upload(@PathVariable Long id, @RequestParam("file") MultipartFile file) { return catalog.uploadImage(id, file); }
    @PreAuthorize(Access.OWNER) @DeleteMapping("/products/{id}/image") public Product removeImage(@PathVariable Long id) { return catalog.removeImage(id); }
}
