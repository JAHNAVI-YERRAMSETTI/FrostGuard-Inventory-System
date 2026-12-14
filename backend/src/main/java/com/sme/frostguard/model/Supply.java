package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "supplies", indexes = @Index(name = "idx_supplies_date", columnList = "supplyDate"))
@Getter @Setter @NoArgsConstructor
public class Supply extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;
    @Column(nullable = false)
    private LocalDate supplyDate;
    @Column(length = 80)
    private String reference;
    @Column(precision = 14, scale = 2)
    private BigDecimal totalAmount = BigDecimal.ZERO;
    /** total cost of goods (sum of batch unit cost x qty) */
    @com.fasterxml.jackson.databind.annotation.JsonSerialize(using = com.sme.frostguard.util.CostSerializer.class)
    @Column(precision = 14, scale = 2)
    private BigDecimal totalCost = BigDecimal.ZERO;
    @Column(length = 500)
    private String remarks;
    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private Enums.TxnStatus status = Enums.TxnStatus.COMPLETED;
    private boolean manualAllocation = false;
    @ManyToOne
    @JoinColumn(name = "created_by")
    private User createdBy;
    @JsonManagedReference
    @OneToMany(mappedBy = "supply", cascade = CascadeType.ALL, fetch = FetchType.EAGER)
    private List<SupplyItem> items = new ArrayList<>();
    private boolean demo = false;
}
