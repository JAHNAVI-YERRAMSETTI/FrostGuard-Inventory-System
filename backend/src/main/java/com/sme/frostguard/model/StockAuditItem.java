package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "stock_audit_items")
@Getter @Setter @NoArgsConstructor
public class StockAuditItem extends BaseEntity {
    @JsonBackReference
    @ManyToOne(optional = false)
    @JoinColumn(name = "audit_id", nullable = false)
    private StockAudit audit;
    @ManyToOne(optional = false)
    @JoinColumn(name = "batch_id", nullable = false)
    private Batch batch;
    private Integer systemQuantity;
    private Integer physicalQuantity;
    private Integer difference;
    @Column(length = 300)
    private String reason;
    private boolean applied = false;
}
