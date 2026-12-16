package com.payrail.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.security.MessageDigest;
import java.util.*;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

@RestController
public class ForgotPasswordController {
    private final JdbcTemplate jdbc;
    private final String encodedKey;
    private final SecureRandom random = new SecureRandom();

    public ForgotPasswordController(JdbcTemplate jdbc,
        @Value("${payrail.recovery.outbox-key:}") String encodedKey) {
        this.jdbc = jdbc;
        this.encodedKey = encodedKey;
    }

    public record Request(String email) {}

    @PostMapping("/api/v1/auth/forgot-password")
    @ResponseStatus(HttpStatus.ACCEPTED)
    @Transactional
    public void forgot(@RequestBody Request request) {
        if (encodedKey.isBlank() || request.email() == null || request.email().length() > 255) return;
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (email.isBlank()) return;
        var counts = jdbc.queryForList("""
            INSERT INTO credential_recovery_throttle(subject_hash,window_started_at,request_count)
            VALUES (?,now(),1)
            ON CONFLICT(subject_hash) DO UPDATE SET
              request_count = CASE WHEN credential_recovery_throttle.window_started_at <= now() - interval '15 minutes'
                THEN 1 ELSE LEAST(credential_recovery_throttle.request_count,4) + 1 END,
              window_started_at = CASE WHEN credential_recovery_throttle.window_started_at <= now() - interval '15 minutes'
                THEN now() ELSE credential_recovery_throttle.window_started_at END
            RETURNING request_count
            """, Integer.class, hash(email));
        if (counts.get(0) > 3) return;
        var users = jdbc.queryForList("""
            SELECT id, credential_version FROM users WHERE lower(email) = ? FOR UPDATE
            """, email);
        if (users.size() != 1) return;
        UUID user = (UUID) users.get(0).get("id");
        long version = ((Number) users.get(0).get("credential_version")).longValue();
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        UUID tokenId = jdbc.queryForObject("""
            INSERT INTO user_credential_tokens(user_id,purpose,token_hash,credential_version,expires_at)
            VALUES (?,'PASSWORD_RESET',?,?,now() + interval '15 minutes') RETURNING id
            """, UUID.class,user,hash(token),version);
        jdbc.update("INSERT INTO credential_email_outbox(token_id,encrypted_payload) VALUES (?,?)",
            tokenId,encrypt(token,tokenId));
    }

    private byte[] encrypt(String token, UUID tokenId) {
        byte[] key = Base64.getDecoder().decode(encodedKey);
        try {
            if (key.length != 32) throw new IllegalStateException("Invalid recovery encryption configuration");
            byte[] nonce = new byte[12];
            random.nextBytes(nonce);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE,new SecretKeySpec(key,"AES"),new GCMParameterSpec(128,nonce));
            cipher.updateAAD(tokenId.toString().getBytes(StandardCharsets.UTF_8));
            byte[] encrypted = cipher.doFinal(token.getBytes(StandardCharsets.UTF_8));
            return java.nio.ByteBuffer.allocate(nonce.length+encrypted.length).put(nonce).put(encrypted).array();
        } catch (java.security.GeneralSecurityException e) {
            throw new IllegalStateException("Recovery encryption failed",e);
        } finally {
            Arrays.fill(key,(byte)0);
        }
    }

    private String hash(String value) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8))); }
        catch (java.security.NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }
}
