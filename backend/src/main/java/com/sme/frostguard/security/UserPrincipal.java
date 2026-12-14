package com.sme.frostguard.security;

import com.sme.frostguard.model.Enums;
import com.sme.frostguard.model.Permission;
import com.sme.frostguard.model.User;
import com.sme.frostguard.util.Perms;
import lombok.Getter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.*;

@Getter
public class UserPrincipal implements UserDetails {
    private final Long id;
    private final String username;
    private final String fullName;
    private final String password;
    private final Enums.RoleName role;
    private final boolean active;
    private final Set<String> permissions;
    private final List<GrantedAuthority> authorities;

    public UserPrincipal(User u) {
        this.id = u.getId();
        this.username = u.getUsername();
        this.fullName = u.getFullName();
        this.password = u.getPasswordHash();
        this.role = u.getRole().getName();
        this.active = u.isActive();
        Set<String> perms = new TreeSet<>();
        if (role == Enums.RoleName.OWNER) perms.addAll(Perms.ALL.keySet());
        else if (role == Enums.RoleName.STAFF) u.getPermissions().stream().map(Permission::getCode).forEach(perms::add);
        this.permissions = Collections.unmodifiableSet(perms);
        List<GrantedAuthority> a = new ArrayList<>();
        a.add(new SimpleGrantedAuthority("ROLE_" + role.name()));
        perms.forEach(p -> a.add(new SimpleGrantedAuthority("PERM_" + p)));
        this.authorities = a;
    }

    public boolean isOwner() { return role == Enums.RoleName.OWNER; }
    public boolean isAdmin() { return role == Enums.RoleName.ADMIN; }
    public boolean isStaff() { return role == Enums.RoleName.STAFF; }
    public boolean has(String perm) { return permissions.contains(perm); }

    @Override public Collection<? extends GrantedAuthority> getAuthorities() { return authorities; }
    @Override public String getPassword() { return password; }
    @Override public String getUsername() { return username; }
    @Override public boolean isAccountNonExpired() { return true; }
    @Override public boolean isAccountNonLocked() { return true; }
    @Override public boolean isCredentialsNonExpired() { return true; }
    @Override public boolean isEnabled() { return active; }
}
