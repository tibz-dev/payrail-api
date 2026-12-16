package com.payrail.user;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/merchant/roles")
public class MerchantRoleController {
    private final JdbcTemplate jdbc;
    public MerchantRoleController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    @GetMapping
    public List<Map<String,Object>> list(Authentication auth) {
        return jdbc.queryForList("""
            SELECT r.id, r.name, r.system_role
            FROM merchant_roles r JOIN merchants m ON m.id = r.merchant_id
            WHERE m.merchant_ref = ? ORDER BY r.name
            """, auth.getName());
    }
}
