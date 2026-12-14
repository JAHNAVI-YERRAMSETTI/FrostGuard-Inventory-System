package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "supply_items")
@Getter @Setter @NoArgsConstructor
public class SupplyItem extends BaseEntity {
    @JsonBackReference
    @ManyToOne(optional = false)
    @JoinColumn(name = "supply_id", nullable = false)
    private Supply supply;
    @ManyToOne(optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;
    @ManyToOne(optional = false)
    @JoinColumn(name = "batch_id", nullable = false)
    private Batch batch;
    @Column(nullable = false)
    private Integer quantity;
    @Column(precision = 12, scale = 2, nullable = false)
    private BigDecimal sellingPrice;
    @com.fasterxml.jackson.databind.annotation.JsonSerialize(using = com.sme.frostguard.util.CostSerializer.class)
    @Column(precision = 12, scale = 2, nullable = false)
    private BigDecimal unitCost;
    @Column(precision = 14, scale = 2)
    private BigDecimal lineTotal;
    private Integer returnedQuantity = 0;
}
