package com.sme.frostguard.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public final class CatalogDtos {
    private CatalogDtos() {}

    public record CategoryRequest(@NotBlank(message = "Category name is required") @Size(max = 80) String name,
                                  @Size(max = 500) String description, String imageKey, Boolean active) {}

    public record UnitRequest(@NotBlank(message = "Unit name is required") String name,
                              @NotBlank(message = "Abbreviation is required") String abbreviation) {}

    public record ProductRequest(@NotBlank(message = "Product code is required") @Size(max = 40) String code,
                                 @NotBlank(message = "Product name is required") @Size(max = 120) String name,
                                 @NotNull(message = "Category is required") Long categoryId,
                                 @Size(max = 80) String brand,
                                 @Size(max = 1000) String description,
                                 @NotNull(message = "Unit is required") Long unitId,
                                 @NotNull(message = "Purchase price is required") @DecimalMin(value = "0.0", message = "Purchase price cannot be negative") BigDecimal purchasePrice,
                                 @NotNull(message = "Selling price is required") @DecimalMin(value = "0.0", message = "Selling price cannot be negative") BigDecimal sellingPrice,
                                 @NotNull(message = "Minimum stock is required") @Min(value = 0, message = "Minimum stock cannot be negative") Integer minStock,
                                 Boolean active) {}

    public record SupplierRequest(@NotBlank(message = "Supplier name is required") @Size(max = 150) String name,
                                  @Size(max = 100) String contactPerson,
                                  @Pattern(regexp = "^$|^[0-9 +()-]{7,20}$", message = "Enter a valid phone number") String phone,
                                  @Email(message = "Enter a valid email") String email,
                                  @Size(max = 400) String address, @Size(max = 500) String productsSupplied,
                                  @Size(max = 120) String paymentTerms, @Size(max = 500) String remarks, Boolean active) {}

    public record CustomerRequest(@NotBlank(message = "Business name is required") @Size(max = 150) String businessName,
                                  @Size(max = 100) String contactPerson,
                                  @Pattern(regexp = "^$|^[0-9 +()-]{7,20}$", message = "Enter a valid phone number") String phone,
                                  @Size(max = 400) String address, @Size(max = 120) String location,
                                  String customerType, @Size(max = 500) String remarks, Boolean active) {}

    public record LocationRequest(@NotBlank(message = "Location name is required") @Size(max = 80) String name,
                                  String type, @Size(max = 300) String description,
                                  @Min(value = 0, message = "Capacity cannot be negative") Integer capacity,
                                  BigDecimal minTemp, BigDecimal maxTemp, Boolean active) {}
}
