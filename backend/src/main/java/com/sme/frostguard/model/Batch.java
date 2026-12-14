package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "batches",
    uniqueConstraints = @UniqueConstraint(name = "uk_batch_product_number_location", columnNames = {"product_id", "batchNumber", "location_id"}),
    indexes = {@Index(name = "idx_batches_expiry", columnList = "expiryDate"), @Index(name = "idx_batches_product", columnList = "product_id")})
@Getter @Setter @NoArgsConstructor
public class Batch extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;
    @Column(nullable = false, length = 50)
    private String batchNumber;
    @ManyToOne
    @JoinColumn(name = "supplier_id")
    private Supplier supplier;
    private LocalDate manufacturingDate;
    @Column(nullable = false)
    private LocalDate receivedDate;
    @Column(nullable = false)
    private LocalDate expiryDate;
    @Column(nullable = false)
    private Integer receivedQuantity;
    @Column(nullable = false)
    private Integer availableQuantity;
    /** actual purchase price per unit for this batch (used for COGS / wastage) */
    @com.fasterxml.jackson.databind.annotation.JsonSerialize(using = com.sme.frostguard.util.CostSerializer.class)
    @Column(precision = 12, scale = 2, nullable = false)
    private BigDecimal unitCost;
    @ManyToOne
    @JoinColumn(name = "location_id")
    private StorageLocation location;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Enums.BatchStatus status = Enums.BatchStatus.ACTIVE;
    @Column(length = 80)
    private String invoiceReference;
    @Column(length = 500)
    private String remarks;
    /** set when this record was split from another batch by a partial transfer */
    private Long parentBatchId;
    private boolean demo = false;
    @Version
    private Long version;
}
