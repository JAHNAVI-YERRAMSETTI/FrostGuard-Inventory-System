package com.sme.frostguard.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Service
public class JwtService {
    private final SecretKey key;
    private final long expirationMs;

    public JwtService(@Value("${frostguard.jwt.secret}") String secret,
                      @Value("${frostguard.jwt.expiration-hours}") long hours) {
        if (secret.length() < 32) throw new IllegalStateException("frostguard.jwt.secret must be at least 32 characters");
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = hours * 3600_000L;
    }

    public String generate(UserPrincipal p) {
        Date now = new Date();
        return Jwts.builder()
                .subject(p.getUsername())
                .claim("uid", p.getId())
                .claim("role", p.getRole().name())
                .issuedAt(now)
                .expiration(new Date(now.getTime() + expirationMs))
                .signWith(key)
                .compact();
    }

    public long getExpirationMs() { return expirationMs; }

    /** returns username or null when invalid/expired */
    public String validateAndGetUsername(String token) {
        try {
            Claims c = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
            return c.getSubject();
        } catch (Exception e) {
            return null;
        }
    }
}
