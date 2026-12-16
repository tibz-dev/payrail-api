package com.payrail.auth;

import com.payrail.common.error.ApiException;
import com.payrail.common.error.ErrorCode;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/auth")
public class CredentialRecoveryController {
    private final JdbcTemplate jdbc;
    private final PasswordEncoder encoder;

    public CredentialRecoveryController(JdbcTemplate jdbc, PasswordEncoder encoder) {
        this.jdbc = jdbc;
        this.encoder = encoder;
    }

    public record RecoveryRequest(String token, String newPassword) {}

    @PostMapping("/reset-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void reset(@RequestBody RecoveryRequest request) {
        complete(request, "PASSWORD_RESET");
    }

    @PostMapping("/activate")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void activate(@RequestBody RecoveryRequest request) {
        complete(request, "ACTIVATION");
    }

    private void complete(RecoveryRequest request, String purpose) {
        if (request.token() == null || !request.token().matches("[A-Za-z0-9_-]{43}")
            || request.newPassword() == null || request.newPassword().length() < 12
            || request.newPassword().isBlank()
            || request.newPassword().getBytes(StandardCharsets.UTF_8).length > 72) throw invalid();

        String digest = hash(request.token());
        var users = jdbc.queryForList("""
            SELECT user_id FROM user_credential_tokens
            WHERE token_hash = ? AND purpose = ? AND consumed_at IS NULL
              AND revoked_at IS NULL AND expires_at > now()
            """, UUID.class, digest, purpose);
        if (users.size() != 1) throw invalid();
        UUID user = users.get(0);

        // Lock the identity first, consistently with authenticated password changes.
        var credentials = jdbc.queryForList("""
            SELECT password_hash, credential_version FROM users WHERE id = ? FOR UPDATE
            """, user);
        if (credentials.size() != 1) throw invalid();
        long version = ((Number) credentials.get(0).get("credential_version")).longValue();
        if (encoder.matches(request.newPassword(), (String) credentials.get(0).get("password_hash"))) throw invalid();

        int consumed = jdbc.update("""
            UPDATE user_credential_tokens SET consumed_at = clock_timestamp()
            WHERE user_id = ? AND token_hash = ? AND purpose = ?
              AND credential_version = ? AND consumed_at IS NULL AND revoked_at IS NULL
              AND expires_at > clock_timestamp()
            """, user, digest, purpose, version);
        if (consumed != 1) throw invalid();

        jdbc.update("""
            UPDATE users SET password_hash = ?, credential_version = credential_version + 1,
              password_changed_at = now(), updated_at = now(), password_change_required = false
            WHERE id = ?
            """, encoder.encode(request.newPassword()), user);
        jdbc.update("""
            UPDATE user_credential_tokens SET revoked_at = now()
            WHERE user_id = ? AND consumed_at IS NULL AND revoked_at IS NULL
            """, user);
        jdbc.update("""
            INSERT INTO user_notifications (merchant_id,user_id,event_type,title,message)
            SELECT merchant_id,user_id,'security.credentials_updated','Credentials updated',
              'Your PayRail account credentials were updated.'
            FROM merchant_memberships WHERE user_id = ? AND removed_at IS NULL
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
            "Invalid or expired recovery request");
    }
}
