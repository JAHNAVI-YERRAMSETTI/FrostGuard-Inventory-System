package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "system_logs", indexes = @Index(name = "idx_sys_created", columnList = "created_at"))
@Getter @Setter @NoArgsConstructor
public class SystemLog extends BaseEntity {
    /** INFO, WARN, ERROR */
    @Column(nullable = false, length = 10)
    private String level;
    @Column(length = 120)
    private String source;
    @Column(nullable = false, length = 1000)
    private String message;
    @Lob
    @Column(columnDefinition = "TEXT")
    private String details;
}
