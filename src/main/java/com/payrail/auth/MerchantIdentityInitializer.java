package com.payrail.auth;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;
import java.util.UUID;

@Service
public class MerchantIdentityInitializer {
    private final JdbcTemplate jdbc;

    public MerchantIdentityInitializer(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void initialize(UUID merchantId, UUID userId) {
        jdbc.update("INSERT INTO merchant_memberships (merchant_id, user_id) VALUES (?, ?)", merchantId, userId);
        jdbc.update("""
            INSERT INTO merchant_roles (merchant_id, name, system_role)
            SELECT ?, r.name, TRUE
            FROM (VALUES ('OWNER'), ('ADMIN'), ('DEVELOPER'), ('FINANCE'), ('VIEWER')) r(name)
            """, merchantId);
        jdbc.update("""
            INSERT INTO merchant_role_permissions (merchant_id, role_id, permission_code)
            SELECT r.merchant_id, r.id, p.code
            FROM merchant_roles r CROSS JOIN permissions p
            WHERE r.merchant_id = ? AND (
                r.name = 'OWNER'
                OR (r.name = 'ADMIN' AND p.code <> 'merchant.manage')
                OR (r.name = 'DEVELOPER' AND p.code IN ('payments.read','payments.create','api_keys.read','api_keys.manage','webhooks.read','webhooks.manage'))
                OR (r.name = 'FINANCE' AND p.code IN ('payments.read','payments.create','ledger.read'))
                OR (r.name = 'VIEWER' AND p.code = 'payments.read')
            )
            """, merchantId);
        int assigned = jdbc.update("""
            INSERT INTO merchant_membership_roles (merchant_id, user_id, role_id)
            SELECT merchant_id, ?, id FROM merchant_roles
            WHERE merchant_id = ? AND name = 'OWNER'
            """, userId, merchantId);
        if (assigned != 1) {
            throw new IllegalStateException("Owner role initialization failed");
        }
    }
}
