package com.sme.frostguard.controller;

import com.sme.frostguard.util.Access;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;

import com.sme.frostguard.model.Category;
import com.sme.frostguard.service.CatalogService;
import com.sme.frostguard.service.SettingsService;

/** Public, non-sensitive information for the landing page. Never exposes inventory, customers, suppliers or finances. */
@RestController
@RequestMapping("/api/public")
public class PublicController {
    private final SettingsService settings;
    private final CatalogService catalog;
    public PublicController(SettingsService settings, CatalogService catalog) { this.settings = settings; this.catalog = catalog; }

    @GetMapping("/business")
    public Map<String, Object> business() {
        Map<String, Object> m = new LinkedHashMap<>();
        for (String k : List.of("name", "type", "association", "address", "phone", "email", "tagline", "about")) m.put(k, settings.get("business." + k));
        m.put("categories", catalog.listCategories().stream().filter(Category::isActive)
                .map(c -> Map.of("name", c.getName(), "imageKey", c.getImageKey() == null ? "other" : c.getImageKey(), "description", c.getDescription() == null ? "" : c.getDescription())).toList());
        m.put("appName", settings.get("system.appName"));
        return m;
    }
}
