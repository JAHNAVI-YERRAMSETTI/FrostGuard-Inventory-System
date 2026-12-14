package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "user_activity_logs", indexes = {
    @Index(name = "idx_act_created", columnList = "created_at"), @Index(name = "idx_act_user", columnList = "userId")})
@Getter @Setter @NoArgsConstructor
public class UserActivityLog extends BaseEntity {
    private Long userId;
    @Column(length = 60)
    private String username;
    @Column(length = 20)
    private String role;
    @Column(nullable = false, length = 60)
    private String action;
    @Column(length = 60)
    private String module;
    @Column(length = 1000)
    private String details;
    @Column(length = 60)
    private String ipAddress;
}
