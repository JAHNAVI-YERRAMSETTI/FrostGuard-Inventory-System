package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "temperature_logs", indexes = @Index(name = "idx_temp_recorded", columnList = "recordedAt"))
@Getter @Setter @NoArgsConstructor
public class TemperatureLog extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "location_id", nullable = false)
    private StorageLocation location;
    @Column(precision = 5, scale = 1, nullable = false)
    private BigDecimal temperature;
    @Column(nullable = false)
    private LocalDateTime recordedAt;
    @Column(length = 300)
    private String remarks;
    private boolean outOfRange = false;
    @ManyToOne
    @JoinColumn(name = "recorded_by")
    private User recordedBy;
    private boolean demo = false;
}
