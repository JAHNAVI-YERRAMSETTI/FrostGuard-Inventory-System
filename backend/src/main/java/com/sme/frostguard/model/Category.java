package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "categories")
@Getter @Setter @NoArgsConstructor
public class Category extends BaseEntity {
    @Column(nullable = false, unique = true, length = 80)
    private String name;
    @Column(length = 500)
    private String description;
    /** key of the fallback image used in the UI (icecream, paneer, curd ...) */
    @Column(length = 40)
    private String imageKey;
    private boolean active = true;
}
