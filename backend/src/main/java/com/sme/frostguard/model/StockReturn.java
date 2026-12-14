package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "returns")
@Getter @Setter @NoArgsConstructor
public class StockReturn extends BaseEntity {
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Enums.ReturnType returnType;
    @ManyToOne
    @JoinColumn(name = "customer_id")
    private Customer customer;
    @ManyToOne
    @JoinColumn(name = "supplier_id")
    private Supplier supplier;
    @ManyToOne
    @JoinColumn(name = "supply_item_id")
    private SupplyItem supplyItem;
    @ManyToOne(optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;
    @ManyToOne(optional = false)
    @JoinColumn(name = "batch_id", nullable = false)
    private Batch batch;
    @Column(nullable = false)
    private Integer quantity;
    @Column(nullable = false)
    private LocalDate returnDate;
    @Column(length = 300)
    private String reason;
    /** selling price per unit credited back to the customer (customer returns) */
    @Column(precision = 12, scale = 2)
    private BigDecimal unitPrice;
    @com.fasterxml.jackson.databind.annotation.JsonSerialize(using = com.sme.frostguard.util.CostSerializer.class)
    @Column(precision = 12, scale = 2)
    private BigDecimal unitCost;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Enums.ReturnStatus status = Enums.ReturnStatus.PENDING;
    @Column(length = 300)
    private String inspectionNote;
    @ManyToOne
    @JoinColumn(name = "recorded_by")
    private User recordedBy;
    @ManyToOne
    @JoinColumn(name = "approved_by")
    private User approvedBy;
    private LocalDateTime decidedAt;
    private boolean demo = false;
}
