package com.payrail.config;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import javax.sql.DataSource;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class IdentityMigrationUpgradeTest {
    @Autowired DataSource dataSource;

    @Test void existingMerchantAndPaymentSurviveUpgrade() throws Exception {
        String schema="upgrade_"+UUID.randomUUID().toString().replace("-","");
        try {
            Flyway.configure().dataSource(dataSource).schemas(schema).defaultSchema(schema)
                .locations("classpath:db/migration").target("7").load().migrate();
            try(var c=dataSource.getConnection(); var s=c.createStatement()) {
                s.execute("SET search_path TO "+schema+",public");
                s.execute("INSERT INTO users(id,email,password_hash) VALUES ('00000000-0000-0000-0000-000000000001','upgrade@example.invalid','synthetic-hash')");
                s.execute("INSERT INTO merchants(id,merchant_ref,user_id,business_name,contact_name) VALUES ('00000000-0000-0000-0000-000000000002','mch_upgrade','00000000-0000-0000-0000-000000000001','Upgrade test','Test')");
                s.execute("INSERT INTO payments(payment_ref,merchant_id,amount_minor,reference,checkout_token,expires_at) VALUES ('pay_upgrade','00000000-0000-0000-0000-000000000002',100,'test','synthetic-checkout',now()+interval '1 hour')");
                s.execute("RESET search_path");
            }
            var flyway=Flyway.configure().dataSource(dataSource).schemas(schema).defaultSchema(schema)
                .locations("classpath:db/migration").target("18").load();
            flyway.migrate();
            flyway.validate();
            try(var c=dataSource.getConnection(); var s=c.createStatement()) {
                try(var rs=s.executeQuery("SELECT count(*) FROM "+schema+".payments WHERE payment_ref='pay_upgrade' AND amount_minor=100")) {
                    assertTrue(rs.next()); assertEquals(1,rs.getInt(1));
                }
                try(var rs=s.executeQuery("SELECT count(*) FROM "+schema+".merchant_membership_roles mr JOIN "+schema+".merchant_roles r ON r.merchant_id=mr.merchant_id AND r.id=mr.role_id JOIN "+schema+".merchant_role_permissions p ON p.merchant_id=r.merchant_id AND p.role_id=r.id WHERE r.name='OWNER' AND p.permission_code='merchant.manage' AND mr.user_id='00000000-0000-0000-0000-000000000001'")) {
                    assertTrue(rs.next()); assertEquals(1,rs.getInt(1));
                }
                try(var rs=s.executeQuery("SELECT credential_version,password_change_required FROM "+schema+".users WHERE email='upgrade@example.invalid'")) {
                    assertTrue(rs.next()); assertEquals(0,rs.getLong(1)); assertFalse(rs.getBoolean(2));
                }
            }
        } finally {
            try(var c=dataSource.getConnection(); var s=c.createStatement()) {
                s.execute("DROP SCHEMA IF EXISTS "+schema+" CASCADE");
            }
        }
    }
}
