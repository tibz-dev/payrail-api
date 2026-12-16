package com.payrail.config;

import com.payrail.auth.JwtTokenProvider;
import com.payrail.auth.MerchantIdentityInitializer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.AfterEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class JwtAccessIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired JwtTokenProvider tokens;
    @Autowired JwtAuthFilter filter;
    @Autowired MerchantIdentityInitializer initializer;
    record Workspace(UUID id, UUID owner, String ref) {}

    private Workspace workspace() {
        UUID owner=jdbc.queryForObject("INSERT INTO users(email,password_hash,created_at,updated_at) VALUES (?,?,now(),now()) RETURNING id",
            UUID.class,UUID.randomUUID()+"@example.invalid","test-only-hash");
        String ref="mch_"+UUID.randomUUID().toString().replace("-","");
        UUID id=jdbc.queryForObject("INSERT INTO merchants(merchant_ref,user_id,business_name,contact_name,created_at,updated_at) VALUES (?,?,'Test','Test',now(),now()) RETURNING id",UUID.class,ref,owner);
        initializer.initialize(id,owner);
        return new Workspace(id,owner,ref);
    }

    @AfterEach void clear() { SecurityContextHolder.clearContext(); }

    private void check(String token,boolean allowed) throws Exception {
        SecurityContextHolder.clearContext();
        var request=new MockHttpServletRequest("GET","/api/v1/users/me");
        request.addHeader("Authorization","Bearer "+token);
        var response=new MockHttpServletResponse();
        var reached=new AtomicBoolean(false);
        filter.doFilter(request,response,(req,res)->reached.set(true));
        assertEquals(allowed,reached.get());
        assertEquals(allowed?200:401,response.getStatus());
        if(allowed) assertNotNull(SecurityContextHolder.getContext().getAuthentication());
        else assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test void currentOwnerTokenAccepted() throws Exception {
        var w=workspace();
        check(tokens.generateToken(w.ref(),w.owner(),0),true);
    }

    @Test void staleVersionRejected() throws Exception {
        var w=workspace();
        String token=tokens.generateToken(w.ref(),w.owner(),0);
        jdbc.update("UPDATE users SET credential_version=1 WHERE id=?",w.owner());
        check(token,false);
    }

    @Test void pendingActivationRejected() throws Exception {
        var w=workspace();
        jdbc.update("UPDATE users SET password_change_required=true WHERE id=?",w.owner());
        check(tokens.generateToken(w.ref(),w.owner(),0),false);
    }

    @Test void wrongWorkspaceRejected() throws Exception {
        var a=workspace(); var b=workspace();
        check(tokens.generateToken(b.ref(),a.owner(),0),false);
    }

    @Test void disabledMembershipRejected() throws Exception {
        var w=workspace();
        jdbc.update("UPDATE merchant_memberships SET status='DISABLED' WHERE merchant_id=? AND user_id=?",w.id(),w.owner());
        check(tokens.generateToken(w.ref(),w.owner(),0),false);
    }

    @Test void activeRestrictionRejected() throws Exception {
        var w=workspace();
        jdbc.update("""
            INSERT INTO membership_restrictions(merchant_id,user_id,actor_user_id,kind,reason)
            VALUES (?,?,?,'BAN','Synthetic security test')
            """,w.id(),w.owner(),w.owner());
        check(tokens.generateToken(w.ref(),w.owner(),0),false);
    }
}
