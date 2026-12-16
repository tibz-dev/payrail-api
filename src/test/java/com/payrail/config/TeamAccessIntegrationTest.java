package com.payrail.config;

import com.payrail.auth.AuthService;
import com.payrail.auth.JwtTokenProvider;
import com.payrail.auth.MerchantIdentityInitializer;
import com.payrail.auth.dto.LoginRequest;
import com.payrail.common.error.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties="payrail.identity.team-access-enabled=true")
@Transactional
class TeamAccessIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder encoder;
    @Autowired AuthService auth;
    @Autowired JwtTokenProvider tokens;
    @Autowired MerchantIdentityInitializer initializer;
    @Autowired WebApplicationContext context;
    record Member(UUID id,UUID merchant,String ref,String email) {}
    private UUID user(String email) {
        return jdbc.queryForObject("INSERT INTO users(email,password_hash,created_at,updated_at) VALUES (?,?,now(),now()) RETURNING id",UUID.class,email,encoder.encode("Synthetic-test-password"));
    }
    private Member member() {
        UUID owner=user(UUID.randomUUID()+"@example.invalid");
        String ref="mch_"+UUID.randomUUID().toString().replace("-","");
        UUID merchant=jdbc.queryForObject("INSERT INTO merchants(merchant_ref,user_id,business_name,contact_name,created_at,updated_at) VALUES (?,?,'Test','Test',now(),now()) RETURNING id",UUID.class,ref,owner);
        initializer.initialize(merchant,owner);
        String email=UUID.randomUUID()+"@example.invalid";
        UUID id=user(email);
        jdbc.update("INSERT INTO merchant_memberships(merchant_id,user_id) VALUES (?,?)",merchant,id);
        jdbc.update("INSERT INTO merchant_membership_roles(merchant_id,user_id,role_id) SELECT merchant_id,?,id FROM merchant_roles WHERE merchant_id=? AND name='VIEWER'",id,merchant);
        return new Member(id,merchant,ref,email);
    }
    @Test void viewerCanLoginButCannotManageTeam() throws Exception {
        var m=member();
        assertNotNull(auth.login(new LoginRequest(m.email(),"Synthetic-test-password",m.ref())));
        var mvc=MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        String bearer="Bearer "+tokens.generateToken(m.ref(),m.id(),0);
        mvc.perform(get("/api/v1/users/me").header("Authorization",bearer)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/merchant/users").header("Authorization",bearer)).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/merchant/roles").header("Authorization",bearer)).andExpect(status().isForbidden());
    }
    @Test void auditPermissionEnforcedOverHttp() throws Exception {
        var m=member();
        UUID owner=jdbc.queryForObject("SELECT user_id FROM merchants WHERE id=?",UUID.class,m.merchant());
        UUID event=jdbc.queryForObject("INSERT INTO security_audit_events(merchant_id,actor_user_id,event_type,resource_type) VALUES (?,?,'role.created','ROLE') RETURNING id",UUID.class,m.merchant(),owner);
        var mvc=MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        String path="/api/v1/merchant/audit-logs";
        String viewer="Bearer "+tokens.generateToken(m.ref(),m.id(),0);
        String admin="Bearer "+tokens.generateToken(m.ref(),owner,0);
        mvc.perform(get(path)).andExpect(status().isForbidden());
        mvc.perform(get(path).header("Authorization",viewer)).andExpect(status().isForbidden());
        mvc.perform(get(path+"/"+event).header("Authorization",viewer)).andExpect(status().isForbidden());
        mvc.perform(get(path).header("Authorization",admin)).andExpect(status().isOk());
        mvc.perform(get(path+"/"+event).header("Authorization",admin)).andExpect(status().isOk());
        var foreign=member();
        UUID foreignOwner=jdbc.queryForObject("SELECT user_id FROM merchants WHERE id=?",UUID.class,foreign.merchant());
        mvc.perform(get(path+"/"+event).header("Authorization","Bearer "+tokens.generateToken(foreign.ref(),foreignOwner,0))).andExpect(status().isNotFound());
        mvc.perform(delete(path+"/"+event).header("Authorization",admin)).andExpect(status().isForbidden());
    }
    @Test void removedMemberCannotLogin() {
        var m=member();
        jdbc.update("UPDATE merchant_memberships SET removed_at=now() WHERE merchant_id=? AND user_id=?",m.merchant(),m.id());
        assertThrows(ApiException.class,()->auth.login(new LoginRequest(m.email(),"Synthetic-test-password",m.ref())));
    }
    @Test void pendingActivationCannotLogin() {
        var m=member();
        jdbc.update("UPDATE users SET password_change_required=true WHERE id=?",m.id());
        assertThrows(ApiException.class,()->auth.login(new LoginRequest(m.email(),"Synthetic-test-password",m.ref())));
    }
}
