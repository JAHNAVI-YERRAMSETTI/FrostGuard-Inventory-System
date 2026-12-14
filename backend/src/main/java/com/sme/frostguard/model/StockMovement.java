package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "stock_movements", indexes = {
    @Index(name = "idx_mov_created", columnList = "created_at"),
    @Index(name = "idx_mov_batch", columnList = "batch_id"),
    @Index(name = "idx_mov_type", columnList = "movementType")})
@Getter @Setter @NoArgsConstructor
public class StockMovement extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;
    @ManyToOne(optional = false)
    @JoinColumn(name = "batch_id", nullable = false)
    private Batch batch;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private Enums.MovementType movementType;
    private Integer previousQuantity;
    /** signed change (+ in, - out) */
    private Integer changeQuantity;
    private Integer resultingQuantity;
    @Column(length = 500)
    private String reason;
    @Column(length = 40)
    private String referenceType;
    private Long referenceId;
    /** id of the movement this one reverses (corrections preserve the original) */
    private Long reversalOf;
    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;
    private boolean demo = false;
}
