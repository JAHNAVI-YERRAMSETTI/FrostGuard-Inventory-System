package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "suppliers")
@Getter @Setter @NoArgsConstructor
public class Supplier extends BaseEntity {
    @Column(nullable = false, length = 150)
    private String name;
    @Column(length = 100)
    private String contactPerson;
    @Column(length = 20)
    private String phone;
    @Column(length = 120)
    private String email;
    @Column(length = 400)
    private String address;
    @Column(length = 500)
    private String productsSupplied;
    @Column(length = 120)
    private String paymentTerms;
    @Column(length = 500)
    private String remarks;
    private boolean active = true;
    private boolean demo = false;
}
