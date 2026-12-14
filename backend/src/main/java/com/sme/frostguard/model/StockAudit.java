package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "stock_audits")
@Getter @Setter @NoArgsConstructor
public class StockAudit extends BaseEntity {
    @Column(nullable = false)
    private LocalDate auditDate;
    @ManyToOne
    @JoinColumn(name = "location_id")
    private StorageLocation location;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Enums.AuditStatus status = Enums.AuditStatus.DRAFT;
    @Column(length = 500)
    private String remarks;
    @ManyToOne
    @JoinColumn(name = "created_by")
    private User createdBy;
    @ManyToOne
    @JoinColumn(name = "completed_by")
    private User completedBy;
    private LocalDateTime completedAt;
    @JsonManagedReference
    @OneToMany(mappedBy = "audit", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private List<StockAuditItem> items = new ArrayList<>();
    private boolean demo = false;
}
