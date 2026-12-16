package com.payrail.config;

import com.payrail.auth.*;
import com.payrail.user.*;
import com.payrail.common.error.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties={"payrail.identity.sessions-enabled=true","payrail.identity.team-access-enabled=true"})
@Transactional
class SessionSecurityIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired MerchantIdentityInitializer initializer;
    @Autowired UserSessionService issuer;
    @Autowired JwtTokenProvider tokens;
    @Autowired JwtAuthFilter filter;
    @Autowired SessionController sessions;
    @Autowired MerchantDeviceController devices;
    record Workspace(UUID merchant,UUID owner,UUID member,String ref) {}
    UUID user() {
        return jdbc.queryForObject("INSERT INTO users(email,password_hash,created_at,updated_at) VALUES (?,'unused-test-hash',now(),now()) RETURNING id",UUID.class,UUID.randomUUID()+"@example.invalid");
    }
    Workspace workspace() {
        UUID owner=user(), member=user();
        String ref="mch_"+UUID.randomUUID().toString().replace("-","");
        UUID merchant=jdbc.queryForObject("INSERT INTO merchants(merchant_ref,user_id,business_name,contact_name,created_at,updated_at) VALUES (?,?,'Test','Test',now(),now()) RETURNING id",UUID.class,ref,owner);
        initializer.initialize(merchant,owner);
        jdbc.update("INSERT INTO merchant_memberships(merchant_id,user_id) VALUES (?,?)",merchant,member);
        return new Workspace(merchant,owner,member,ref);
    }
    UsernamePasswordAuthenticationToken auth(Workspace w,UUID user) {
        var a=new UsernamePasswordAuthenticationToken(w.ref(),null,List.of());
        a.setDetails(user); return a;
    }
    String issue(Workspace w,UUID identifier) {
        return issuer.issue(w.ref(),w.member(),0,identifier,"Synthetic device");
    }
    UUID device(String token) {
        return jdbc.queryForObject("SELECT device_id FROM user_sessions WHERE id=?",UUID.class,tokens.getSessionId(token));
    }
    boolean accepted(String token) throws Exception {
        SecurityContextHolder.clearContext();
        try {
            var request=new MockHttpServletRequest("GET","/api/v1/users/me");
            request.addHeader("Authorization","Bearer "+token);
            var response=new MockHttpServletResponse();
            var reached=new AtomicBoolean();
            filter.doFilter(request,response,(req,res)->reached.set(SecurityContextHolder.getContext().getAuthentication()!=null));
            return reached.get();
        } finally { SecurityContextHolder.clearContext(); }
    }
    @Test void validSessionAcceptedAndLegacyRejected() throws Exception {
        var w=workspace();
        assertTrue(accepted(issue(w,UUID.randomUUID())));
        assertFalse(accepted(tokens.generateToken(w.ref(),w.member(),0)));
    }
    @Test void revokedSessionRejected() throws Exception {
        var w=workspace(); String token=issue(w,UUID.randomUUID());
        sessions.revoke(auth(w,w.member()),tokens.getSessionId(token));
        assertFalse(accepted(token));
    }
    @Test void foreignSessionCannotBeRevoked() throws Exception {
        var a=workspace(); var b=workspace(); String token=issue(b,UUID.randomUUID());
        assertThrows(ApiException.class,()->sessions.revoke(auth(a,a.member()),tokens.getSessionId(token)));
        assertTrue(accepted(token));
    }
    @Test void foreignDeviceCannotBeBlocked() throws Exception {
        var a=workspace(); var b=workspace(); String token=issue(b,UUID.randomUUID());
        assertThrows(ApiException.class,()->devices.block(auth(a,a.owner()),device(token),new MerchantDeviceController.BlockRequest("Test")));
        assertTrue(accepted(token));
    }
    @Test void nonOwnerCannotBlockDevice() {
        var w=workspace(); String token=issue(w,UUID.randomUUID());
        assertThrows(ApiException.class,()->devices.block(auth(w,w.member()),device(token),new MerchantDeviceController.BlockRequest("Test")));
    }
    @Test void blockedDeviceCannotAuthenticateOrIssueSession() throws Exception {
        var w=workspace(); UUID identifier=UUID.randomUUID(); String token=issue(w,identifier);
        devices.block(auth(w,w.owner()),device(token),new MerchantDeviceController.BlockRequest("Test"));
        assertFalse(accepted(token));
        assertThrows(ApiException.class,()->issue(w,identifier));
    }
    @Test void restoredDeviceRequiresNewSession() throws Exception {
        var w=workspace(); UUID identifier=UUID.randomUUID(); String token=issue(w,identifier);
        devices.block(auth(w,w.owner()),device(token),new MerchantDeviceController.BlockRequest("Test"));
        devices.unblock(auth(w,w.owner()),device(token));
        assertFalse(accepted(token));
        assertTrue(accepted(issue(w,identifier)));
    }
}
