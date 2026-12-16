package com.payrail.user;

import com.payrail.common.error.ApiException;
import com.payrail.common.error.ErrorCode;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/users/me")
public class SessionController {
    private final JdbcTemplate jdbc;
    public SessionController(JdbcTemplate jdbc) { this.jdbc=jdbc; }

    private UUID user(Authentication auth) {
        if(auth==null || !(auth.getDetails() instanceof UUID id))
            throw new ApiException(ErrorCode.UNAUTHORIZED,HttpStatus.UNAUTHORIZED,"User authentication required");
        return id;
    }

    @GetMapping("/devices")
    public List<Map<String,Object>> devices(Authentication auth) {
        return jdbc.queryForList("""
            SELECT d.id,d.display_name,d.created_at,d.last_seen_at,d.blocked_at
            FROM user_devices d JOIN merchants m ON m.id=d.merchant_id
            WHERE m.merchant_ref=? AND d.user_id=?
            ORDER BY d.last_seen_at DESC,d.id LIMIT 100
            """,auth.getName(),user(auth));
    }

    @GetMapping("/sessions")
    public List<Map<String,Object>> sessions(Authentication auth) {
        return jdbc.queryForList("""
            SELECT s.id,s.device_id,d.display_name,s.created_at,s.expires_at
            FROM user_sessions s JOIN user_devices d ON d.id=s.device_id
            JOIN merchants m ON m.id=s.merchant_id JOIN users u ON u.id=s.user_id
            WHERE m.merchant_ref=? AND s.user_id=? AND s.revoked_at IS NULL
            AND s.expires_at>now() AND d.blocked_at IS NULL AND s.credential_version=u.credential_version
            ORDER BY s.created_at DESC,s.id LIMIT 100
            """,auth.getName(),user(auth));
    }

    @DeleteMapping("/sessions/{id}")
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revoke(Authentication auth,@PathVariable UUID id) {
        int changed=jdbc.update("""
            UPDATE user_sessions s SET revoked_at=COALESCE(s.revoked_at,now())
            FROM merchants m WHERE m.id=s.merchant_id AND m.merchant_ref=? AND s.user_id=? AND s.id=?
            """,auth.getName(),user(auth),id);
        if(changed!=1) throw new ApiException(ErrorCode.NOT_FOUND,HttpStatus.NOT_FOUND,"Session not found");
    }

    @PostMapping("/sessions/revoke-all")
    @Transactional
    public Map<String,Integer> revokeAll(Authentication auth) {
        UUID id=user(auth);
        jdbc.queryForObject("SELECT id FROM users WHERE id=? FOR UPDATE",UUID.class,id);
        return Map.of("affected",jdbc.update("""
            UPDATE user_sessions s SET revoked_at=now()
            FROM merchants m WHERE m.id=s.merchant_id AND m.merchant_ref=? AND s.user_id=? AND s.revoked_at IS NULL
            """,auth.getName(),id));
    }
}
