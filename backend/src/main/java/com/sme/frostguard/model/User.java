package com.sme.frostguard.model;

import com.fasterxml.jackson.annotation.*;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity @Table(name = "users", indexes = @Index(name = "idx_users_role", columnList = "role_id"))
@Getter @Setter @NoArgsConstructor
public class User extends BaseEntity {
    @Column(nullable = false, length = 100)
    private String fullName;
    @Column(nullable = false, unique = true, length = 60)
    private String username;
    @Column(length = 120)
    private String email;
    @Column(length = 20)
    private String phone;
    @JsonIgnore
    @Column(nullable = false)
    private String passwordHash;
    @ManyToOne(optional = false)
    @JoinColumn(name = "role_id", nullable = false)
    private Role role;
    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(name = "user_permissions",
        joinColumns = @JoinColumn(name = "user_id"),
        inverseJoinColumns = @JoinColumn(name = "permission_id"),
        uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "permission_id"}))
    private Set<Permission> permissions = new HashSet<>();
    private boolean active = true;
    private boolean mustChangePassword = false;
    /** protected technical accounts cannot be modified by the Owner */
    private boolean protectedAccount = false;
    private boolean setupCompleted = false;
    private boolean demo = false;
    /** Self-registered staff waiting for the Owner's approval (cannot sign in until approved). */
    private boolean pendingApproval = false;
    private LocalDateTime lastLoginAt;
    @JsonIgnore
    @ManyToOne
    @JoinColumn(name = "created_by")
    private User createdBy;
}
