package com.sme.frostguard.controller;

import com.sme.frostguard.util.Access;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;

import com.sme.frostguard.dto.CatalogDtos.LocationRequest;
import com.sme.frostguard.dto.OpsDtos.TemperatureRequest;
import com.sme.frostguard.model.*;
import com.sme.frostguard.service.*;

/** Freezers / storage locations and manual temperature records. */
@RestController
@RequestMapping("/api")
public class StorageController {
    private final CatalogService catalog;
    private final InventoryService inventory;
    private final OperationsService ops;
    public StorageController(CatalogService catalog, InventoryService inventory, OperationsService ops) { this.catalog = catalog; this.inventory = inventory; this.ops = ops; }

    @PreAuthorize(Access.STORAGE_VIEW) @GetMapping("/locations") public List<StorageLocation> list() { return catalog.listLocations(); }
    @PreAuthorize(Access.STORAGE_VIEW) @GetMapping("/locations/stock") public List<Map<String, Object>> stock() { return inventory.locationStock(); }
    @PreAuthorize(Access.OWNER) @PostMapping("/locations") public ResponseEntity<StorageLocation> create(@Valid @RequestBody LocationRequest r) { return ResponseEntity.status(HttpStatus.CREATED).body(catalog.saveLocation(null, r)); }
    @PreAuthorize(Access.OWNER) @PutMapping("/locations/{id}") public StorageLocation update(@PathVariable Long id, @Valid @RequestBody LocationRequest r) { return catalog.saveLocation(id, r); }
    @PreAuthorize(Access.OWNER) @PatchMapping("/locations/{id}/active") public StorageLocation active(@PathVariable Long id, @RequestParam boolean value) { return catalog.setLocationActive(id, value); }

    @PreAuthorize(Access.STORAGE_VIEW) @GetMapping("/temperatures") public List<TemperatureLog> temps(@RequestParam(required = false) Long locationId) { return ops.temperatures(locationId); }
    @PreAuthorize(Access.TEMPERATURE_RECORD) @PostMapping("/temperatures") public ResponseEntity<TemperatureLog> record(@Valid @RequestBody TemperatureRequest r) { return ResponseEntity.status(HttpStatus.CREATED).body(ops.recordTemperature(r)); }
}
