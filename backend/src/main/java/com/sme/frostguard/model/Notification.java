package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "notifications", indexes = @Index(name = "idx_notif_read", columnList = "isRead"))
@Getter @Setter @NoArgsConstructor
public class Notification extends BaseEntity {
    /** EXPIRY, LOW_STOCK, WASTAGE, TEMPERATURE, RETURN, SYSTEM */
    @Column(nullable = false, length = 30)
    private String type;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Enums.Severity severity = Enums.Severity.INFO;
    @Column(nullable = false, length = 200)
    private String title;
    @Column(length = 600)
    private String message;
    @Column(length = 200)
    private String link;
    @Column(name = "isRead")
    private boolean read = false;
    /** dedupe key so the same alert is not raised repeatedly */
    @Column(unique = true, length = 120)
    private String refKey;
    /** OWNER (business alerts) or ADMIN (technical alerts) */
    @Column(length = 20)
    private String audience = "OWNER";
}
