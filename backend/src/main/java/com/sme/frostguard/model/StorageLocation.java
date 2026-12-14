package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "storage_locations")
@Getter @Setter @NoArgsConstructor
public class StorageLocation extends BaseEntity {
    @Column(nullable = false, unique = true, length = 80)
    private String name;
    /** FREEZER, CHILLER, COLD_ROOM, DRY_STORE */
    @Column(length = 30)
    private String type;
    @Column(length = 300)
    private String description;
    private Integer capacity;
    @Column(precision = 5, scale = 1)
    private BigDecimal minTemp;
    @Column(precision = 5, scale = 1)
    private BigDecimal maxTemp;
    private boolean active = true;
    private boolean demo = false;
}
