package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "products", indexes = {
    @Index(name = "idx_products_name", columnList = "name"),
    @Index(name = "idx_products_category", columnList = "category_id")})
@Getter @Setter @NoArgsConstructor
public class Product extends BaseEntity {
    @Column(nullable = false, unique = true, length = 40)
    private String code;
    @Column(nullable = false, length = 120)
    private String name;
    @ManyToOne(optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;
    @Column(length = 80)
    private String brand;
    @Column(length = 1000)
    private String description;
    @ManyToOne(optional = false)
    @JoinColumn(name = "unit_id", nullable = false)
    private Unit unit;
    @com.fasterxml.jackson.databind.annotation.JsonSerialize(using = com.sme.frostguard.util.CostSerializer.class)
    @Column(precision = 12, scale = 2, nullable = false)
    private BigDecimal purchasePrice = BigDecimal.ZERO;
    @Column(precision = 12, scale = 2, nullable = false)
    private BigDecimal sellingPrice = BigDecimal.ZERO;
    @Column(nullable = false)
    private Integer minStock = 0;
    @Column(length = 300)
    private String imageUrl;
    private boolean active = true;
    private boolean demo = false;
}
