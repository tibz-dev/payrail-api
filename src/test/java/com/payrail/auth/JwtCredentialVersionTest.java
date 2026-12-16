package com.payrail.auth;

import org.junit.jupiter.api.Test;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import java.util.Date;
import static org.junit.jupiter.api.Assertions.*;

class JwtCredentialVersionTest {
    private static final String SECRET = "test-only-secret-at-least-thirty-two-bytes-long";
    private final JwtTokenProvider provider = new JwtTokenProvider(SECRET, 60);

    @Test
    void signedTokenCarriesIdentityAndCredentialVersion() {
        UUID user = UUID.randomUUID();
        String token = provider.generateToken("mch_test", user, 7L);
        assertTrue(provider.isValid(token));
        assertEquals(user, provider.getUserId(token));
        assertEquals("mch_test", provider.getMerchantRef(token));
        assertEquals(7L, provider.getCredentialVersion(token));
    }

    @Test
    void legacyTokenHasNoUsableCredentialVersion() {
        String token = Jwts.builder().subject("mch_test")
            .claim("uid", UUID.randomUUID().toString())
            .expiration(new Date(System.currentTimeMillis()+60000))
            .signWith(Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8)))
            .compact();
        assertThrows(RuntimeException.class, () -> provider.getCredentialVersion(token));
    }
}
