package com.payrail.user;

import com.payrail.common.error.ApiException;
import com.payrail.common.error.ErrorCode;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

@RestController
public class PasswordController {
    private final JdbcTemplate jdbc;
    private final PasswordEncoder encoder;
    public PasswordController(JdbcTemplate jdbc, PasswordEncoder encoder) {
        this.jdbc = jdbc;
        this.encoder = encoder;
    }

    public record ChangeRequest(String currentPassword, String newPassword) {}

    @PostMapping("/api/v1/users/me/change-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void change(Authentication auth, @RequestBody ChangeRequest request) {
        if (!(auth.getDetails() instanceof UUID user)) throw new ApiException(ErrorCode.UNAUTHORIZED,HttpStatus.UNAUTHORIZED,"Authentication required");
        if (request.currentPassword() == null || request.currentPassword().getBytes(StandardCharsets.UTF_8).length > 72 ||
            request.newPassword() == null || request.newPassword().isBlank() || request.newPassword().length() < 12 ||
            request.newPassword().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ApiException(ErrorCode.VALIDATION_ERROR,HttpStatus.BAD_REQUEST,"Invalid password length");
        }
        var hashes = jdbc.queryForList("SELECT password_hash FROM users WHERE id = ? FOR UPDATE",String.class,user);
        if (hashes.size() != 1 || !encoder.matches(request.currentPassword(),hashes.get(0))) {
            throw new ApiException(ErrorCode.INVALID_CREDENTIALS,HttpStatus.UNAUTHORIZED,"Invalid current password");
        }
        if (encoder.matches(request.newPassword(),hashes.get(0))) {
            throw new ApiException(ErrorCode.VALIDATION_ERROR,HttpStatus.BAD_REQUEST,"Choose a different password");
        }
        jdbc.update("UPDATE users SET password_hash = ?, credential_version = credential_version + 1, password_changed_at = now(), updated_at = now(), password_change_required = false WHERE id = ?",encoder.encode(request.newPassword()),user);
        jdbc.update("UPDATE user_sessions SET revoked_at=now() WHERE user_id=? AND revoked_at IS NULL",user);
        jdbc.update("UPDATE user_credential_tokens SET revoked_at = now() WHERE user_id = ? AND consumed_at IS NULL AND revoked_at IS NULL",user);
        jdbc.update("""
            INSERT INTO user_notifications (merchant_id,user_id,event_type,title,message)
            SELECT merchant_id,user_id,'security.password_changed','Password changed','Your PayRail password was changed.'
            FROM merchant_memberships WHERE user_id = ? AND removed_at IS NULL
            """,user);
    }
}
