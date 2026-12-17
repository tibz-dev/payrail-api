package com.payrail.user;

import com.payrail.auth.MerchantIdentityInitializer;
import com.payrail.common.error.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class AuditIsolationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired MerchantIdentityInitializer initializer;
    @Autowired AuditLogController audit;
    @Autowired MerchantTeamController team;
    record Workspace(UUID id,UUID owner,UUID member,String ref) {}
    UUID user() {
        return jdbc.queryForObject("INSERT INTO users(email,password_hash,created_at,updated_at) VALUES (?,'unused-test-hash',now(),now()) RETURNING id",UUID.class,UUID.randomUUID()+"@example.invalid");
    }
    Workspace workspace() {
        UUID owner=user(),member=user();
        String ref="mch_"+UUID.randomUUID().toString().replace("-","");
        UUID id=jdbc.queryForObject("INSERT INTO merchants(merchant_ref,user_id,business_name,contact_name,created_at,updated_at) VALUES (?,?,'Test','Test',now(),now()) RETURNING id",UUID.class,ref,owner);
        initializer.initialize(id,owner);
        jdbc.update("INSERT INTO merchant_memberships(merchant_id,user_id) VALUES (?,?)",id,member);
        return new Workspace(id,owner,member,ref);
    }
    UsernamePasswordAuthenticationToken auth(Workspace w) {
        var a=new UsernamePasswordAuthenticationToken(w.ref(),null,List.of());
        a.setDetails(w.owner()); return a;
    }
    UUID event(Workspace w,String type) {
        return jdbc.queryForObject("INSERT INTO security_audit_events(merchant_id,actor_user_id,target_user_id,event_type,resource_type) VALUES (?,?,?,?,'MEMBERSHIP') RETURNING id",UUID.class,w.id(),w.owner(),w.member(),type);
    }
    @Test void countedPageIsScopedAndFiltered() {
        var a=workspace();var b=workspace();
        UUID id=event(a,"membership.block");event(a,"membership.restore");event(b,"membership.block");
        var page=audit.page(auth(a),"membership.block",a.owner(),a.member(),null,null,1,0);
        assertEquals(1L,page.total());assertEquals(id,page.items().get(0).get("id"));
        assertTrue(audit.page(auth(a),"membership.block",null,null,null,null,1,1).items().isEmpty());
    }
    @Test void listExcludesForeignWorkspace() {
        var a=workspace(); var b=workspace();
        UUID local=event(a,"membership.block"); event(b,"membership.block");
        var rows=audit.list(auth(a),null,null,null,null,null,50,0);
        assertEquals(1,rows.size()); assertEquals(local,rows.get(0).get("id"));
    }
    @Test void detailRejectsForeignWorkspace() {
        var a=workspace(); var b=workspace();
        UUID foreign=event(b,"membership.block");
        assertThrows(ApiException.class,()->audit.detail(auth(a),foreign));
    }
    @Test void filtersAndPagination() {
        var w=workspace(); UUID id=event(w,"membership.block"); event(w,"membership.restore");
        var rows=audit.list(auth(w),"membership.block",w.owner(),w.member(),null,null,1,0);
        assertEquals(1,rows.size()); assertEquals(id,rows.get(0).get("id"));
        assertTrue(audit.list(auth(w),"membership.block",w.owner(),w.member(),null,null,1,1).isEmpty());
    }
    @Test void invalidPaginationRejected() {
        var w=workspace();
        assertThrows(ApiException.class,()->audit.list(auth(w),null,null,null,null,null,101,0));
    }
    @Test void restorationPreservesBlockingReason() {
        var w=workspace();
        team.block(auth(w),w.member(),new MerchantTeamController.RestrictionRequest("Synthetic reason",null));
        team.unblock(auth(w),w.member(),new MerchantTeamController.RestrictionRequest("Synthetic restoration",null));
        var rows=audit.list(auth(w),"membership.block",w.owner(),w.member(),null,null,50,0);
        assertEquals(1,rows.size()); assertEquals("Synthetic reason",rows.get(0).get("reason"));
        assertEquals(1,audit.list(auth(w),"membership.restore",null,null,null,null,50,0).size());
    }
}
