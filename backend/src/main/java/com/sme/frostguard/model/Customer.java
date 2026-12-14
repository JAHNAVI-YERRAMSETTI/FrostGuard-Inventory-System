package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "customers", indexes = @Index(name = "idx_customers_name", columnList = "businessName"))
@Getter @Setter @NoArgsConstructor
public class Customer extends BaseEntity {
    @Column(nullable = false, length = 150)
    private String businessName;
    @Column(length = 100)
    private String contactPerson;
    @Column(length = 20)
    private String phone;
    @Column(length = 400)
    private String address;
    @Column(length = 120)
    private String location;
    /** SUPERMARKET, SHOP, RESTAURANT, HOTEL, CATERER, DISTRIBUTOR, OTHER */
    @Column(length = 30)
    private String customerType;
    @Column(length = 500)
    private String remarks;
    private boolean active = true;
    private boolean demo = false;
}
