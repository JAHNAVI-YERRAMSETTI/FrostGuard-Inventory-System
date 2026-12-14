package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "wastage", indexes = @Index(name = "idx_wastage_date", columnList = "wastageDate"))
@Getter @Setter @NoArgsConstructor
public class Wastage extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;
    @ManyToOne(optional = false)
    @JoinColumn(name = "batch_id", nullable = false)
    private Batch batch;
    @Column(nullable = false)
    private Integer quantity;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private Enums.WastageReason reason;
    @Column(nullable = false)
    private LocalDate wastageDate;
    @com.fasterxml.jackson.databind.annotation.JsonSerialize(using = com.sme.frostguard.util.CostSerializer.class)
    @Column(precision = 12, scale = 2)
    private BigDecimal unitCost;
    @com.fasterxml.jackson.databind.annotation.JsonSerialize(using = com.sme.frostguard.util.CostSerializer.class)
    @Column(precision = 14, scale = 2)
    private BigDecimal estimatedLoss;
    @Column(length = 500)
    private String remarks;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Enums.ApprovalStatus status = Enums.ApprovalStatus.PENDING;
    @ManyToOne
    @JoinColumn(name = "reported_by")
    private User reportedBy;
    @ManyToOne
    @JoinColumn(name = "approved_by")
    private User approvedBy;
    private LocalDateTime decidedAt;
    @Column(length = 300)
    private String decisionNote;
    private boolean demo = false;
}
