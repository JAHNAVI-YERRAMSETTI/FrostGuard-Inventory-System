package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "purchase_items")
@Getter @Setter @NoArgsConstructor
public class PurchaseItem extends BaseEntity {
    @JsonBackReference
    @ManyToOne(optional = false)
    @JoinColumn(name = "purchase_id", nullable = false)
    private Purchase purchase;
    @ManyToOne(optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;
    @ManyToOne
    @JoinColumn(name = "batch_id")
    private Batch batch;
    @Column(nullable = false)
    private Integer quantity;
    @com.fasterxml.jackson.databind.annotation.JsonSerialize(using = com.sme.frostguard.util.CostSerializer.class)
    @Column(precision = 12, scale = 2, nullable = false)
    private BigDecimal unitCost;
    @com.fasterxml.jackson.databind.annotation.JsonSerialize(using = com.sme.frostguard.util.CostSerializer.class)
    @Column(precision = 14, scale = 2)
    private BigDecimal lineTotal;
}
