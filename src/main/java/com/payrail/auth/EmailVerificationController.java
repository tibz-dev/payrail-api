package com.payrail.auth;

import com.payrail.common.error.ApiException;
import com.payrail.common.error.ErrorCode;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/auth")
public class EmailVerificationController {
    private final JdbcTemplate jdbc;

    public EmailVerificationController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record VerificationRequest(String token) {}

    @PostMapping("/verify-email")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void verify(@RequestBody VerificationRequest request) {
        if (request.token() == null || !request.token().matches("[A-Za-z0-9_-]{43}")) throw invalid();
        String digest = hash(request.token());
        var users = jdbc.queryForList("""
            SELECT user_id FROM user_credential_tokens
            WHERE token_hash=? AND purpose='EMAIL_VERIFICATION'
              AND consumed_at IS NULL AND revoked_at IS NULL AND expires_at>now()
            """, UUID.class, digest);
        if (users.size() != 1) throw invalid();
        UUID user = users.get(0);
        var rows = jdbc.queryForList("""
            SELECT credential_version FROM users
            WHERE id=? AND email_verification_required=true AND password_change_required=false
            FOR UPDATE
            """, Long.class, user);
        if (rows.size() != 1) throw invalid();
        int consumed = jdbc.update("""
            UPDATE user_credential_tokens SET consumed_at=clock_timestamp()
            WHERE user_id=? AND token_hash=? AND purpose='EMAIL_VERIFICATION'
              AND credential_version=? AND consumed_at IS NULL AND revoked_at IS NULL
              AND expires_at>clock_timestamp()
            """, user, digest, rows.get(0));
        if (consumed != 1) throw invalid();
        jdbc.update("UPDATE users SET email_verification_required=false, updated_at=now() WHERE id=?", user);
        jdbc.update("""
            UPDATE user_credential_tokens SET revoked_at=now()
            WHERE user_id=? AND purpose='EMAIL_VERIFICATION' AND consumed_at IS NULL AND revoked_at IS NULL
            """, user);
    }

    private String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                .digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private ApiException invalid() {
        return new ApiException(ErrorCode.VALIDATION_ERROR, HttpStatus.BAD_REQUEST,
            "Invalid or expired verification request");
    }
}
