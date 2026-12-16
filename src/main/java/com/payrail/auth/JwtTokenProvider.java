package com.payrail.auth;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;

@Component
public class JwtTokenProvider {

    private final SecretKey key;
    private final long expiryMinutes;

    public JwtTokenProvider(
            @Value("${payrail.jwt.secret}") String secret,
            @Value("${payrail.jwt.expiry-minutes}") long expiryMinutes
    ) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes());
        this.expiryMinutes = expiryMinutes;
    }

    public String generateToken(String merchantRef, java.util.UUID userId, long credentialVersion) {
        return generateToken(merchantRef,userId,credentialVersion,null);
    }

    public String generateToken(String merchantRef, java.util.UUID userId, long credentialVersion, java.util.UUID sessionId) {
        Instant now = Instant.now();
        Instant expiry = now.plus(expiryMinutes, ChronoUnit.MINUTES);

        return Jwts.builder()
                .subject(merchantRef)
                .claim("uid", userId.toString())
                .claim("cv", credentialVersion)
                .claim("sid", sessionId == null ? null : sessionId.toString())
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiry))
                .signWith(key)
                .compact();
    }

    public Instant getExpiry(String token) {
        return Jwts.parser().verifyWith(key).build()
                .parseSignedClaims(token).getPayload().getExpiration().toInstant();
    }

    public String getMerchantRef(String token) {
        return Jwts.parser().verifyWith(key).build()
                .parseSignedClaims(token).getPayload().getSubject();
    }

    public java.util.UUID getUserId(String token) {
        return java.util.UUID.fromString(Jwts.parser().verifyWith(key).build()
                .parseSignedClaims(token).getPayload().get("uid", String.class));
    }

    public long getCredentialVersion(String token) {
        return Jwts.parser().verifyWith(key).build()
                .parseSignedClaims(token).getPayload().get("cv", Long.class);
    }

    public java.util.UUID getSessionId(String token) {
        String sid=Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload().get("sid",String.class);
        return sid==null ? null : java.util.UUID.fromString(sid);
    }

    public boolean isValid(String token) {
        try {
            Jwts.parser().verifyWith(key).build().parseSignedClaims(token);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}