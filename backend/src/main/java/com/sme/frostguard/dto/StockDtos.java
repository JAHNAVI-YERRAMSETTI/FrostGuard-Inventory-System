package com.sme.frostguard.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public final class StockDtos {
    private StockDtos() {}

    public record StockInRequest(@NotNull(message = "Product is required") Long productId,
                                 @NotBlank(message = "Batch number is required") @Size(max = 50) String batchNumber,
                                 Long supplierId,
                                 LocalDate manufacturingDate,
                                 @NotNull(message = "Received date is required") LocalDate receivedDate,
                                 @NotNull(message = "Expiry date is required") LocalDate expiryDate,
                                 @NotNull(message = "Quantity is required") @Min(value = 1, message = "Quantity must be at least 1") Integer quantity,
                                 @DecimalMin(value = "0.0", message = "Purchase price cannot be negative") BigDecimal unitCost,
                                 Long locationId,
                                 @Size(max = 80) String invoiceReference,
                                 @Size(max = 500) String remarks) {}

    public record PurchaseItemRequest(@NotNull(message = "Product is required") Long productId,
                                      @NotBlank(message = "Batch number is required") @Size(max = 50) String batchNumber,
                                      @NotNull(message = "Quantity is required") @Min(value = 1, message = "Quantity must be at least 1") Integer quantity,
                                      @DecimalMin(value = "0.0", message = "Purchase price cannot be negative") BigDecimal unitCost,
                                      LocalDate manufacturingDate,
                                      @NotNull(message = "Expiry date is required") LocalDate expiryDate,
                                      Long locationId) {}

    public record PurchaseRequest(@NotNull(message = "Supplier is required") Long supplierId,
                                  @Size(max = 80) String invoiceNumber,
                                  @NotNull(message = "Purchase date is required") LocalDate purchaseDate,
                                  @Size(max = 500) String remarks,
                                  @NotEmpty(message = "Add at least one item") List<@Valid PurchaseItemRequest> items) {}

    public record Allocation(@NotNull Long batchId, @NotNull @Min(1) Integer quantity) {}

    public record SupplyItemRequest(@NotNull(message = "Product is required") Long productId,
                                    @NotNull(message = "Quantity is required") @Min(value = 1, message = "Quantity must be at least 1") Integer quantity,
                                    @DecimalMin(value = "0.0", message = "Selling price cannot be negative") BigDecimal sellingPrice,
                                    List<@Valid Allocation> allocations) {}

    public record SupplyRequest(@NotNull(message = "Customer is required") Long customerId,
                                @NotNull(message = "Supply date is required") LocalDate supplyDate,
                                @Size(max = 80) String reference,
                                @Size(max = 500) String remarks,
                                @NotEmpty(message = "Add at least one product") List<@Valid SupplyItemRequest> items) {}

    public record AllocationDto(Long batchId, String batchNumber, LocalDate expiryDate, long daysToExpiry,
                                Integer availableQuantity, Integer allocate, String location) {}

    public record FefoResponse(Long productId, String productName, String unit, int requested, long available,
                               boolean sufficient, String message, List<AllocationDto> allocations) {}

    public record AdjustmentRequest(@NotNull(message = "Batch is required") Long batchId,
                                    @NotNull(message = "Quantity change is required") Integer change,
                                    @NotBlank(message = "Reason is required") @Size(max = 500) String reason) {}

    public record TransferRequest(@NotNull(message = "Batch is required") Long batchId,
                                  @NotNull(message = "Destination is required") Long toLocationId,
                                  @NotNull(message = "Quantity is required") @Min(value = 1, message = "Quantity must be at least 1") Integer quantity,
                                  LocalDate transferDate, @Size(max = 300) String remarks) {}

    public record ReasonRequest(@NotBlank(message = "Reason is required") @Size(max = 500) String reason) {}

    public record BatchUpdateRequest(@NotBlank(message = "Batch number is required") @Size(max = 50) String batchNumber,
                                     LocalDate manufacturingDate,
                                     @NotNull(message = "Expiry date is required") LocalDate expiryDate,
                                     @NotNull @DecimalMin(value = "0.0", message = "Unit cost cannot be negative") BigDecimal unitCost,
                                     Long supplierId, String status, @Size(max = 500) String remarks) {}

    public record AssignLocationRequest(@NotNull(message = "Location is required") Long locationId) {}

    public record ProductStockDto(Long productId, String code, String name, Long categoryId, String category, String categoryImageKey,
                                  String brand, String unit, Integer minStock, long sellableQuantity, long expiredQuantity,
                                  long blockedQuantity, long totalQuantity, int batchCount, LocalDate nearestExpiry,
                                  BigDecimal stockValue, String status, String imageUrl, boolean active) {}

    public record BatchDto(Long id, Long productId, String productCode, String productName, String category, String unit,
                           String batchNumber, Long supplierId, String supplierName, LocalDate manufacturingDate, LocalDate receivedDate,
                           LocalDate expiryDate, long daysToExpiry, String expiryState, Integer receivedQuantity, Integer availableQuantity,
                           BigDecimal unitCost, BigDecimal stockValue, Long locationId, String locationName, String status,
                           boolean sellable, String risk, int riskScore, String riskReason, String invoiceReference, String remarks, boolean demo) {}
}
