package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "support_tickets")
@Getter @Setter @NoArgsConstructor
public class SupportTicket extends BaseEntity {
    @Column(nullable = false, length = 150)
    private String subject;
    @Column(length = 2000)
    private String description;
    /** LOW, MEDIUM, HIGH */
    @Column(length = 10)
    private String priority = "MEDIUM";
    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private Enums.TicketStatus status = Enums.TicketStatus.OPEN;
    @Column(length = 2000)
    private String response;
    @ManyToOne
    @JoinColumn(name = "raised_by")
    private User raisedBy;
    @ManyToOne
    @JoinColumn(name = "handled_by")
    private User handledBy;
}
