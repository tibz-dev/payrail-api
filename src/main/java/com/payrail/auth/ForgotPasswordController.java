package com.payrail.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;

@RestController
public class ForgotPasswordController {
    private final JdbcTemplate jdbc;
    private final String encodedKey;
    private final CredentialTokenIssuer issuer;

    public ForgotPasswordController(JdbcTemplate jdbc,
        @Value("${payrail.recovery.outbox-key:}") String encodedKey, CredentialTokenIssuer issuer) {
        this.jdbc = jdbc;
        this.encodedKey = encodedKey;
        this.issuer = issuer;
    }

    public record Request(String email) {}

    @PostMapping("/api/v1/auth/forgot-password")
    @ResponseStatus(HttpStatus.ACCEPTED)
    @Transactional
    public void forgot(@RequestBody Request request) {
        requestRecovery(request, false);
    }

    @PostMapping("/api/v1/auth/resend-activation")
    @ResponseStatus(HttpStatus.ACCEPTED)
    @Transactional
    public void resendActivation(@RequestBody Request request) {
        requestRecovery(request, true);
    }

    @PostMapping("/api/v1/auth/resend-verification")
    @ResponseStatus(HttpStatus.ACCEPTED)
    @Transactional
    public void resendVerification(@RequestBody Request request) {
        requestRecovery(request, true);
    }

    private void requestRecovery(Request request, boolean activation) {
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
            SELECT id, credential_version, password_change_required, email_verification_required FROM users WHERE lower(email) = ? FOR UPDATE
            """, email);
        if (users.size() != 1) return;
        UUID user = (UUID) users.get(0).get("id");
        long version = ((Number) users.get(0).get("credential_version")).longValue();
        if (Boolean.TRUE.equals(users.get(0).get("email_verification_required"))) {
            issuer.issueEmailVerification(user, version);
            return;
        }
        if (activation && !Boolean.TRUE.equals(users.get(0).get("password_change_required"))) return;
        issuer.issue(user, version, activation);
    }

    private String hash(String value) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8))); }
        catch (java.security.NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }
}
