package com.payrail.user;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.HashSet;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import com.payrail.common.error.ApiException;
import com.payrail.common.error.ErrorCode;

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
    public record RoleRequest(String name, List<String> permissions) {}
    public record AssignmentRequest(List<UUID> userIds, UUID roleId) {}

    @GetMapping("/permissions")
    public List<String> permissions() {
        return jdbc.queryForList("SELECT code FROM permissions ORDER BY code", String.class);
    }

    @PostMapping
    @Transactional
    public Map<String,UUID> create(Authentication auth, @RequestBody RoleRequest request) {
        UUID merchant = owner(auth);
        if (request.name() == null || !request.name().matches("[A-Z][A-Z0-9_]{1,79}")
            || request.permissions() == null || request.permissions().isEmpty()
            || request.permissions().stream().anyMatch(java.util.Objects::isNull)
            || request.permissions().contains("merchant.manage")
            || !permissions().containsAll(request.permissions())
            || new HashSet<>(request.permissions()).size() != request.permissions().size()) throw invalid();
        if (Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM merchant_roles WHERE merchant_id = ? AND name = ?)", Boolean.class, merchant, request.name()))) throw invalid();
        UUID id = jdbc.queryForObject("INSERT INTO merchant_roles (merchant_id,name) VALUES (?,?) RETURNING id", UUID.class, merchant, request.name());
        for (String permission : request.permissions()) {
            jdbc.update("INSERT INTO merchant_role_permissions (merchant_id,role_id,permission_code) VALUES (?,?,?)", merchant,id,permission);
        }
        audit(merchant,auth,null,id,"role.created");
        return Map.of("id",id);
    }

    @PostMapping("/assign")
    @Transactional
    public Map<String,Integer> assign(Authentication auth, @RequestBody AssignmentRequest request) {
        UUID merchant = owner(auth);
        if (request.roleId() == null || request.userIds() == null || request.userIds().isEmpty()
            || request.userIds().size() > 100 || request.userIds().stream().anyMatch(java.util.Objects::isNull)
            || new HashSet<>(request.userIds()).size() != request.userIds().size()) throw invalid();
        if (!Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM merchant_roles WHERE merchant_id = ? AND id = ? AND name <> 'OWNER')",Boolean.class,merchant,request.roleId()))) throw invalid();
        for (UUID target : request.userIds()) {
            if (target.equals(auth.getDetails()) || !Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM merchant_memberships WHERE merchant_id = ? AND user_id = ? AND removed_at IS NULL AND status = 'ACTIVE')",Boolean.class,merchant,target))) throw invalid();
        }
        for (UUID target : request.userIds()) {
            jdbc.update("DELETE FROM merchant_membership_roles WHERE merchant_id = ? AND user_id = ?",merchant,target);
            jdbc.update("INSERT INTO merchant_membership_roles (merchant_id,user_id,role_id) VALUES (?,?,?)",merchant,target,request.roleId());
            audit(merchant,auth,target,request.roleId(),"role.assigned");
            jdbc.update("INSERT INTO user_notifications (merchant_id,user_id,event_type,title,message) VALUES (?,?,?,?,?)",merchant,target,"membership.role_changed","Role updated","Your workspace role has changed.");
        }
        return Map.of("affected",request.userIds().size());
    }


    @GetMapping("/{id}")
    @Transactional(readOnly=true)
    public Map<String,Object> detail(Authentication auth,@PathVariable UUID id) {
        var rows=jdbc.queryForList("SELECT r.id,r.name,r.system_role,r.merchant_id FROM merchant_roles r JOIN merchants m ON m.id=r.merchant_id WHERE m.merchant_ref=? AND r.id=?",auth.getName(),id);
        if(rows.size()!=1) throw new ApiException(ErrorCode.NOT_FOUND,HttpStatus.NOT_FOUND,"Role not found");
        var row=rows.get(0);
        return Map.of("id",id,"name",row.get("name"),"system_role",row.get("system_role"),"permissions",
            jdbc.queryForList("SELECT permission_code FROM merchant_role_permissions WHERE merchant_id=? AND role_id=? ORDER BY permission_code",String.class,row.get("merchant_id"),id));
    }

    @PatchMapping("/{id}")
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void edit(Authentication auth,@PathVariable UUID id,@RequestBody RoleRequest request) {
        UUID merchant=owner(auth);
        requireCustom(merchant,id);
        if(request.name()==null || !request.name().matches("[A-Z][A-Z0-9_]{1,79}")
            || request.permissions()==null || request.permissions().isEmpty()
            || request.permissions().stream().anyMatch(java.util.Objects::isNull)
            || request.permissions().contains("merchant.manage")
            || !permissions().containsAll(request.permissions())
            || new HashSet<>(request.permissions()).size()!=request.permissions().size()) throw invalid();
        if(Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS(SELECT 1 FROM merchant_roles WHERE merchant_id=? AND name=? AND id<>?)",Boolean.class,merchant,request.name(),id))) throw invalid();
        jdbc.update("UPDATE merchant_roles SET name=? WHERE merchant_id=? AND id=?",request.name(),merchant,id);
        jdbc.update("DELETE FROM merchant_role_permissions WHERE merchant_id=? AND role_id=?",merchant,id);
        for(String permission:request.permissions()) jdbc.update("INSERT INTO merchant_role_permissions(merchant_id,role_id,permission_code) VALUES (?,?,?)",merchant,id,permission);
        audit(merchant,auth,null,id,"role.updated");
        jdbc.update("""
            INSERT INTO user_notifications(merchant_id,user_id,event_type,title,message)
            SELECT merchant_id,user_id,'membership.role_changed','Role updated','Your workspace role permissions have changed.'
            FROM merchant_membership_roles WHERE merchant_id=? AND role_id=?
            """,merchant,id);
    }

    @DeleteMapping("/{id}")
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(Authentication auth,@PathVariable UUID id) {
        UUID merchant=owner(auth);
        requireCustom(merchant,id);
        if(Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS(SELECT 1 FROM merchant_membership_roles WHERE merchant_id=? AND role_id=?)",Boolean.class,merchant,id)))
            throw new ApiException(ErrorCode.VALIDATION_ERROR,HttpStatus.CONFLICT,"Reassign members before deleting this role");
        if(Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS(SELECT 1 FROM merchant_invitations WHERE merchant_id=? AND role_id=?)",Boolean.class,merchant,id)))
            throw new ApiException(ErrorCode.VALIDATION_ERROR,HttpStatus.CONFLICT,"Role has invitation history");
        jdbc.update("DELETE FROM merchant_role_permissions WHERE merchant_id=? AND role_id=?",merchant,id);
        jdbc.update("DELETE FROM merchant_roles WHERE merchant_id=? AND id=?",merchant,id);
        audit(merchant,auth,null,id,"role.deleted");
    }

    private void audit(UUID merchant,Authentication auth,UUID target,UUID role,String event) {
        jdbc.update("INSERT INTO security_audit_events(merchant_id,actor_user_id,target_user_id,event_type,resource_type,resource_id) VALUES (?,?,?,?,'ROLE',?)",merchant,auth.getDetails(),target,event,role);
    }

    private void requireCustom(UUID merchant,UUID id) {
        if(!Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS(SELECT 1 FROM merchant_roles WHERE merchant_id=? AND id=? AND NOT system_role)",Boolean.class,merchant,id))) throw invalid();
    }

    private UUID owner(Authentication auth) {
        if (!(auth.getDetails() instanceof UUID actor)) throw invalid();
        var ids = jdbc.queryForList("SELECT id FROM merchants WHERE merchant_ref = ? AND user_id = ? FOR UPDATE",UUID.class,auth.getName(),actor);
        if (ids.size() != 1) throw new ApiException(ErrorCode.FORBIDDEN,HttpStatus.FORBIDDEN,"Owner required");
        return ids.get(0);
    }

    private ApiException invalid() {
        return new ApiException(ErrorCode.VALIDATION_ERROR,HttpStatus.BAD_REQUEST,"Invalid role or membership request");
    }
}
