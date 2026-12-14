package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "expenses", indexes = @Index(name = "idx_expense_date", columnList = "expenseDate"))
@Getter @Setter @NoArgsConstructor
public class Expense extends BaseEntity {
    /** ELECTRICITY, TRANSPORT, SALARY, RENT, MAINTENANCE, OTHER */
    @Column(nullable = false, length = 40)
    private String category;
    @Column(precision = 14, scale = 2, nullable = false)
    private BigDecimal amount;
    @Column(nullable = false)
    private LocalDate expenseDate;
    @Column(length = 500)
    private String description;
    @ManyToOne
    @JoinColumn(name = "created_by")
    private User createdBy;
    private boolean demo = false;
}
