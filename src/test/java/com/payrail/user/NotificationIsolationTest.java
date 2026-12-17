package com.payrail.user;

import com.payrail.auth.MerchantIdentityInitializer;
import com.payrail.common.error.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class NotificationIsolationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired MerchantIdentityInitializer initializer;
    @Autowired NotificationController controller;
    record Workspace(UUID merchant,UUID user,String ref) {}
    private UUID user() {
        return jdbc.queryForObject("INSERT INTO users(email,password_hash,created_at,updated_at) VALUES (?,'unused-test-hash',now(),now()) RETURNING id",UUID.class,UUID.randomUUID()+"@example.invalid");
    }
    private Workspace workspace() {
        UUID user=user();
        String ref="mch_"+UUID.randomUUID().toString().replace("-","");
        UUID merchant=jdbc.queryForObject("INSERT INTO merchants(merchant_ref,user_id,business_name,contact_name,created_at,updated_at) VALUES (?,?,'Test','Test',now(),now()) RETURNING id",UUID.class,ref,user);
        initializer.initialize(merchant,user);
        return new Workspace(merchant,user,ref);
    }
    private UsernamePasswordAuthenticationToken auth(Workspace w) {
        var a=new UsernamePasswordAuthenticationToken(w.ref(),null,List.of());
        a.setDetails(w.user());
        return a;
    }
    private UUID notification(Workspace w) {
        return jdbc.queryForObject("INSERT INTO user_notifications(merchant_id,user_id,event_type,title,message) VALUES (?,?,'test.event','Test','Test') RETURNING id",UUID.class,w.merchant(),w.user());
    }
    @Test void countedPageAndDetailsAreScoped() {
        var a=workspace();var b=workspace();
        UUID own=notification(a),foreign=notification(b);
        assertEquals(1L,controller.page(auth(a),25,0,true).total());
        assertEquals(own,controller.details(auth(a),own).get("id"));
        assertThrows(ApiException.class,()->controller.details(auth(a),foreign));
        controller.read(auth(a),own);
        assertEquals(0L,controller.page(auth(a),25,0,true).total());
    }
    @Test void inboxAndCountExcludeOtherRecipientsAndWorkspaces() {
        var a=workspace(); var b=workspace();
        UUID other=user();
        jdbc.update("INSERT INTO merchant_memberships(merchant_id,user_id) VALUES (?,?)",a.merchant(),other);
        UUID own=notification(a);
        notification(b);
        notification(new Workspace(a.merchant(),other,a.ref()));
        assertEquals(1L,controller.unreadCount(auth(a)).get("count").longValue());
        assertEquals(List.of(own),controller.inbox(auth(a),50,0,false).stream().map(n->n.get("id")).toList());
    }
    @Test void foreignNotificationCannotBeMarkedRead() {
        var a=workspace(); var b=workspace();
        UUID foreign=notification(b);
        assertThrows(ApiException.class,()->controller.read(auth(a),foreign));
        assertEquals(1L,controller.unreadCount(auth(b)).get("count").longValue());
    }
    @Test void markAllOnlyAffectsCurrentRecipient() {
        var a=workspace(); var b=workspace();
        notification(a); notification(a); notification(b);
        assertEquals(2,controller.readAll(auth(a)).get("affected").intValue());
        assertEquals(0L,controller.unreadCount(auth(a)).get("count").longValue());
        assertEquals(1L,controller.unreadCount(auth(b)).get("count").longValue());
        assertEquals(0,controller.readAll(auth(a)).get("affected").intValue());
    }
    @Test void individualReadIsIdempotent() {
        var a=workspace(); UUID id=notification(a);
        controller.read(auth(a),id);
        Object first=controller.inbox(auth(a),50,0,false).get(0).get("read_at");
        assertNotNull(first);
        controller.read(auth(a),id);
        assertEquals(first,controller.inbox(auth(a),50,0,false).get(0).get("read_at"));
        assertTrue(controller.inbox(auth(a),50,0,true).isEmpty());
    }
}
