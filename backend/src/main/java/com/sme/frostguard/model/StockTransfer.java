package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "stock_transfers")
@Getter @Setter @NoArgsConstructor
public class StockTransfer extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "source_batch_id", nullable = false)
    private Batch sourceBatch;
    @ManyToOne
    @JoinColumn(name = "target_batch_id")
    private Batch targetBatch;
    @ManyToOne
    @JoinColumn(name = "from_location_id")
    private StorageLocation fromLocation;
    @ManyToOne(optional = false)
    @JoinColumn(name = "to_location_id", nullable = false)
    private StorageLocation toLocation;
    @Column(nullable = false)
    private Integer quantity;
    @Column(nullable = false)
    private LocalDate transferDate;
    @Column(length = 300)
    private String remarks;
    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;
    private boolean demo = false;
}
