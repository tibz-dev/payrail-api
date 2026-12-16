package com.payrail.user;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import com.payrail.common.error.ApiException;
import com.payrail.common.error.ErrorCode;
import org.springframework.http.HttpStatus;
import java.util.List;
import java.util.UUID;

@RestController
public class CurrentUserController {
    private final JdbcTemplate jdbc;

    public CurrentUserController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record Workspace(String merchantRef, String businessName) {}
    public record Profile(UUID userId, String email, Workspace workspace,
                          List<String> roles, List<String> permissions) {}

    @GetMapping("/api/v1/users/me")
    public Profile me(Authentication auth) {
        if (auth == null || !(auth.getDetails() instanceof UUID userId)) {
            throw new ApiException(ErrorCode.UNAUTHORIZED,HttpStatus.UNAUTHORIZED,"Authentication required");
        }
        var rows = jdbc.query("""
            SELECT u.email, m.merchant_ref, m.business_name
            FROM merchant_memberships mm
            JOIN users u ON u.id = mm.user_id
            JOIN merchants m ON m.id = mm.merchant_id
            WHERE mm.user_id = ? AND m.merchant_ref = ? AND mm.status = 'ACTIVE' AND mm.removed_at IS NULL
            """, (rs, n) -> new Profile(userId, rs.getString("email"),
                new Workspace(rs.getString("merchant_ref"), rs.getString("business_name")),
                List.of(), List.of()), userId, auth.getName());
        if (rows.size() != 1) {
            throw new ApiException(ErrorCode.UNAUTHORIZED,HttpStatus.UNAUTHORIZED,"Authentication required");
        }
        var roles = jdbc.queryForList("""
            SELECT r.name FROM merchant_membership_roles mr
            JOIN merchant_roles r ON r.merchant_id = mr.merchant_id AND r.id = mr.role_id
            JOIN merchants m ON m.id = mr.merchant_id
            WHERE mr.user_id = ? AND m.merchant_ref = ?
            ORDER BY r.name
            """, String.class, userId, auth.getName());
        var permissions = auth.getAuthorities().stream()
            .map(GrantedAuthority::getAuthority)
            .filter(p -> !p.equals("JWT")).distinct().sorted().toList();
        var profile = rows.get(0);
        return new Profile(userId, profile.email(), profile.workspace(), roles, permissions);
    }
}
