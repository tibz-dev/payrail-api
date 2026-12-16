package com.payrail.user;

import com.payrail.auth.MerchantIdentityInitializer;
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

@SpringBootTest
@Transactional
class MerchantRoleIsolationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired MerchantIdentityInitializer initializer;
    @Autowired MerchantRoleController roles;
    record Workspace(UUID id,UUID owner,String ref) {}
    private UUID user() {
        return jdbc.queryForObject("INSERT INTO users(email,password_hash,created_at,updated_at) VALUES (?,?,now(),now()) RETURNING id",UUID.class,UUID.randomUUID()+"@example.invalid","test-only-hash");
    }
    private Workspace workspace() {
        UUID owner=user();
        String ref="mch_"+UUID.randomUUID().toString().replace("-","");
        UUID id=jdbc.queryForObject("INSERT INTO merchants(merchant_ref,user_id,business_name,contact_name,created_at,updated_at) VALUES (?,?,'Test','Test',now(),now()) RETURNING id",UUID.class,ref,owner);
        initializer.initialize(id,owner);
        return new Workspace(id,owner,ref);
    }
    private UUID member(Workspace w) {
        UUID id=user();
        jdbc.update("INSERT INTO merchant_memberships(merchant_id,user_id) VALUES (?,?)",w.id(),id);
        return id;
    }
    private UUID role(Workspace w,String name) {
        return jdbc.queryForObject("SELECT id FROM merchant_roles WHERE merchant_id=? AND name=?",UUID.class,w.id(),name);
    }
    private UsernamePasswordAuthenticationToken auth(Workspace w,UUID actor) {
        var a=new UsernamePasswordAuthenticationToken(w.ref(),null,List.of(new SimpleGrantedAuthority("roles.manage")));
        a.setDetails(actor); return a;
    }
    @Test void ownerCannotAssignOwnerRole() {
        var w=workspace(); UUID target=member(w);
        assertThrows(ApiException.class,()->roles.assign(auth(w,w.owner()),new MerchantRoleController.AssignmentRequest(List.of(target),role(w,"OWNER"))));
    }
    @Test void ownerCannotDowngradeSelf() {
        var w=workspace();
        assertThrows(ApiException.class,()->roles.assign(auth(w,w.owner()),new MerchantRoleController.AssignmentRequest(List.of(w.owner()),role(w,"VIEWER"))));
    }
    @Test void foreignRoleRejected() {
        var a=workspace(); var b=workspace(); UUID target=member(a);
        assertThrows(ApiException.class,()->roles.assign(auth(a,a.owner()),new MerchantRoleController.AssignmentRequest(List.of(target),role(b,"VIEWER"))));
    }
    @Test void foreignMemberRejected() {
        var a=workspace(); var b=workspace(); UUID target=member(b);
        assertThrows(ApiException.class,()->roles.assign(auth(a,a.owner()),new MerchantRoleController.AssignmentRequest(List.of(target),role(a,"VIEWER"))));
    }
    @Test void customRoleCannotGrantMerchantManagement() {
        var w=workspace();
        assertThrows(ApiException.class,()->roles.create(auth(w,w.owner()),new MerchantRoleController.RoleRequest("CUSTOM",List.of("merchant.manage"))));
    }
    @Test void nonOwnerCannotCreateRole() {
        var w=workspace(); UUID actor=member(w);
        assertThrows(ApiException.class,()->roles.create(auth(w,actor),new MerchantRoleController.RoleRequest("CUSTOM",List.of("payments.read"))));
    }
    @Test void ownerCanAssignLocalViewerRole() {
        var w=workspace(); UUID target=member(w); UUID viewer=role(w,"VIEWER");
        assertEquals(1,roles.assign(auth(w,w.owner()),new MerchantRoleController.AssignmentRequest(List.of(target),viewer)).get("affected"));
        assertEquals(viewer,jdbc.queryForObject("SELECT role_id FROM merchant_membership_roles WHERE merchant_id=? AND user_id=?",UUID.class,w.id(),target));
    }
}
