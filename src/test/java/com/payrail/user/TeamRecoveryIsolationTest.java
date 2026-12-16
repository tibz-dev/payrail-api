package com.payrail.user;

import com.payrail.common.error.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties="payrail.recovery.outbox-key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=")
@Transactional
class TeamRecoveryIsolationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired TeamRecoveryController recovery;

    private UUID user() {
        return jdbc.queryForObject("INSERT INTO users(email,password_hash,created_at,updated_at) VALUES (?,?,now(),now()) RETURNING id",
            UUID.class,UUID.randomUUID()+"@example.invalid","test-only-unusable-hash");
    }
    private record Workspace(UUID id,String ref,UUID owner) {}
    private Workspace workspace() {
        UUID owner=user();
        String ref="mch_"+UUID.randomUUID().toString().replace("-","");
        UUID id=jdbc.queryForObject("""
            INSERT INTO merchants(merchant_ref,user_id,business_name,contact_name,created_at,updated_at)
            VALUES (?,?,'Test business','Test contact',now(),now()) RETURNING id
            """,UUID.class,ref,owner);
        jdbc.update("INSERT INTO merchant_memberships(merchant_id,user_id) VALUES (?,?)",id,owner);
        return new Workspace(id,ref,owner);
    }
    private UUID member(Workspace w) {
        UUID id=user();
        jdbc.update("INSERT INTO merchant_memberships(merchant_id,user_id) VALUES (?,?)",w.id(),id);
        return id;
    }
    private UsernamePasswordAuthenticationToken auth(Workspace w,UUID actor) {
        var auth=new UsernamePasswordAuthenticationToken(w.ref(),null,List.of(new SimpleGrantedAuthority("team.manage")));
        auth.setDetails(actor);
        return auth;
    }
    private int tokens(UUID user) {
        return jdbc.queryForObject("SELECT count(*)::integer FROM user_credential_tokens WHERE user_id=?",Integer.class,user);
    }
    @Test void ownerCannotRequestRecoveryForAnotherTenant() {
        var a=workspace(); var b=workspace(); UUID target=member(b);
        assertThrows(ApiException.class,()->recovery.request(auth(a,a.owner()),target));
        assertEquals(0,tokens(target));
    }
    @Test void nonOwnerCannotRequestRecoveryEvenWithTeamManage() {
        var w=workspace(); UUID actor=member(w); UUID target=member(w);
        assertThrows(ApiException.class,()->recovery.request(auth(w,actor),target));
        assertEquals(0,tokens(target));
    }
    @Test void ownerCannotRequestRecoveryForRemovedMember() {
        var w=workspace(); UUID target=member(w);
        jdbc.update("UPDATE merchant_memberships SET removed_at=now() WHERE merchant_id=? AND user_id=?",w.id(),target);
        assertThrows(ApiException.class,()->recovery.request(auth(w,w.owner()),target));
        assertEquals(0,tokens(target));
    }
    @Test void ownerCanQueueRecoveryForOwnMemberWithoutChangingCredentials() {
        var w=workspace(); UUID target=member(w);
        recovery.request(auth(w,w.owner()),target);
        assertEquals(1,tokens(target));
        assertEquals(1,jdbc.queryForObject("""
            SELECT count(*)::integer FROM credential_email_outbox o JOIN user_credential_tokens t ON t.id=o.token_id WHERE t.user_id=?
            """,Integer.class,target));
        assertEquals(0L,jdbc.queryForObject("SELECT credential_version FROM users WHERE id=?",Long.class,target));
    }
}
