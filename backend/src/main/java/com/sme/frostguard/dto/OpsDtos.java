package com.sme.frostguard.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public final class OpsDtos {
    private OpsDtos() {}

    public record WastageRequest(@NotNull(message = "Batch is required") Long batchId,
                                 @NotNull(message = "Quantity is required") @Min(value = 1, message = "Quantity must be at least 1") Integer quantity,
                                 @NotBlank(message = "Reason is required") String reason,
                                 LocalDate wastageDate,
                                 @Size(max = 500) String remarks) {}

    public record DecisionRequest(@Size(max = 300) String note) {}

    public record ReturnRequest(@NotBlank(message = "Return type is required") String returnType,
                                Long customerId, Long supplierId, Long supplyItemId,
                                @NotNull(message = "Batch is required") Long batchId,
                                @NotNull(message = "Quantity is required") @Min(value = 1, message = "Quantity must be at least 1") Integer quantity,
                                LocalDate returnDate,
                                @Size(max = 300) String reason) {}

    public record ReturnDecisionRequest(@NotBlank(message = "Decision is required") String decision, @Size(max = 300) String note) {}

    public record AuditCreateRequest(LocalDate auditDate, Long locationId, @Size(max = 500) String remarks) {}

    public record AuditCount(@NotNull Long itemId, @NotNull @Min(value = 0, message = "Physical quantity cannot be negative") Integer physicalQuantity, @Size(max = 300) String reason) {}

    public record AuditCountRequest(@NotNull List<@Valid AuditCount> items) {}

    public record TemperatureRequest(@NotNull(message = "Freezer is required") Long locationId,
                                     @NotNull(message = "Temperature is required") @DecimalMin(value = "-60.0", message = "Temperature looks invalid") @DecimalMax(value = "40.0", message = "Temperature looks invalid") BigDecimal temperature,
                                     LocalDateTime recordedAt,
                                     @Size(max = 300) String remarks) {}

    public record ExpenseRequest(@NotBlank(message = "Category is required") String category,
                                 @NotNull(message = "Amount is required") @DecimalMin(value = "0.01", message = "Amount must be greater than zero") BigDecimal amount,
                                 @NotNull(message = "Date is required") LocalDate expenseDate,
                                 @Size(max = 500) String description) {}

    public record TicketRequest(@NotBlank(message = "Subject is required") @Size(max = 150) String subject,
                                @NotBlank(message = "Please describe the problem") @Size(max = 2000) String description,
                                String priority) {}

    public record TicketUpdateRequest(@NotBlank(message = "Status is required") String status, @Size(max = 2000) String response) {}
}
