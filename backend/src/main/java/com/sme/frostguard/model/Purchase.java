package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "purchases")
@Getter @Setter @NoArgsConstructor
public class Purchase extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "supplier_id", nullable = false)
    private Supplier supplier;
    @Column(length = 80)
    private String invoiceNumber;
    @Column(nullable = false)
    private LocalDate purchaseDate;
    @com.fasterxml.jackson.databind.annotation.JsonSerialize(using = com.sme.frostguard.util.CostSerializer.class)
    @Column(precision = 14, scale = 2)
    private BigDecimal totalAmount = BigDecimal.ZERO;
    @Column(length = 500)
    private String remarks;
    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private Enums.TxnStatus status = Enums.TxnStatus.COMPLETED;
    @ManyToOne
    @JoinColumn(name = "created_by")
    private User createdBy;
    @JsonManagedReference
    @OneToMany(mappedBy = "purchase", cascade = CascadeType.ALL, fetch = FetchType.EAGER)
    private List<PurchaseItem> items = new ArrayList<>();
    private boolean demo = false;
}
