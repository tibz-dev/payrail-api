package com.payrail.user;

import com.payrail.common.error.ApiException;
import com.payrail.common.error.ErrorCode;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/merchant/devices")
public class MerchantDeviceController {
    private final JdbcTemplate jdbc;
    public MerchantDeviceController(JdbcTemplate jdbc) { this.jdbc=jdbc; }
    public record BlockRequest(String reason) {}

    private UUID owner(Authentication auth) {
        if(auth==null || !(auth.getDetails() instanceof UUID actor))
            throw new ApiException(ErrorCode.FORBIDDEN,HttpStatus.FORBIDDEN,"Owner required");
        var ids=jdbc.queryForList("SELECT id FROM merchants WHERE merchant_ref=? AND user_id=? FOR UPDATE",UUID.class,auth.getName(),actor);
        if(ids.size()!=1) throw new ApiException(ErrorCode.FORBIDDEN,HttpStatus.FORBIDDEN,"Owner required");
        return ids.get(0);
    }

    @GetMapping
    @Transactional
    public List<Map<String,Object>> list(Authentication auth) {
        return jdbc.queryForList("""
            SELECT id,user_id,display_name,created_at,last_seen_at,blocked_at,block_reason
            FROM user_devices WHERE merchant_id=? ORDER BY last_seen_at DESC,id LIMIT 100
            """,owner(auth));
    }

    public record Page(List<Map<String,Object>> items,long total) {}
    private static final String FIELDS="SELECT id,user_id,display_name,created_at,last_seen_at,blocked_at,block_reason";
    @GetMapping("/page")
    @Transactional(isolation=org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
    public Page page(Authentication auth,@RequestParam(required=false) UUID userId,@RequestParam(defaultValue="0") int offset,@RequestParam(defaultValue="25") int limit) {
        UUID merchant=owner(auth);
        if(offset<0||offset>100000||limit<1||limit>100) throw new ApiException(ErrorCode.VALIDATION_ERROR,HttpStatus.BAD_REQUEST,"Invalid pagination");
        String where=" FROM user_devices WHERE merchant_id=?";
        var args=new java.util.ArrayList<Object>();args.add(merchant);
        if(userId!=null){where+=" AND user_id=?";args.add(userId);}
        Long total=jdbc.queryForObject("SELECT count(*)"+where,Long.class,args.toArray());
        args.add(limit);args.add(offset);
        return new Page(jdbc.queryForList(FIELDS+where+" ORDER BY last_seen_at DESC,id DESC LIMIT ? OFFSET ?",args.toArray()),total==null?0:total);
    }
    @GetMapping("/{id}")
    @Transactional
    public Map<String,Object> details(Authentication auth,@PathVariable UUID id){
        var rows=jdbc.queryForList(FIELDS+" FROM user_devices WHERE merchant_id=? AND id=?",owner(auth),id);
        if(rows.isEmpty())throw missing();
        return rows.get(0);
    }

    private static final String SESSION_FIELDS="""
        SELECT s.id,s.device_id,s.user_id,s.created_at,s.expires_at,s.revoked_at,
        CASE WHEN s.revoked_at IS NOT NULL THEN 'REVOKED'
             WHEN s.expires_at<=now() THEN 'EXPIRED'
             WHEN d.blocked_at IS NOT NULL OR s.credential_version<>u.credential_version THEN 'INVALIDATED'
             ELSE 'UNEXPIRED' END AS status
        """;
    private static final String SESSION_FROM="""
        FROM user_sessions s JOIN user_devices d ON d.id=s.device_id AND d.merchant_id=s.merchant_id AND d.user_id=s.user_id
        JOIN users u ON u.id=s.user_id WHERE s.merchant_id=? AND s.device_id=?
        """;
    @GetMapping("/{id}/sessions")
    @Transactional(isolation=org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
    public Page sessions(Authentication auth,@PathVariable UUID id,@RequestParam(defaultValue="0") int offset,@RequestParam(defaultValue="25") int limit){
        UUID merchant=owner(auth);
        if(offset<0||offset>100000||limit<1||limit>100)throw new ApiException(ErrorCode.VALIDATION_ERROR,HttpStatus.BAD_REQUEST,"Invalid pagination");
        if(!Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS(SELECT 1 FROM user_devices WHERE merchant_id=? AND id=?)",Boolean.class,merchant,id)))throw missing();
        Long total=jdbc.queryForObject("SELECT count(*) "+SESSION_FROM,Long.class,merchant,id);
        return new Page(jdbc.queryForList(SESSION_FIELDS+SESSION_FROM+" ORDER BY s.created_at DESC,s.id DESC LIMIT ? OFFSET ?",merchant,id,limit,offset),total==null?0:total);
    }
    @GetMapping("/{id}/sessions/{sessionId}")
    @Transactional
    public Map<String,Object> sessionDetails(Authentication auth,@PathVariable UUID id,@PathVariable UUID sessionId){
        var rows=jdbc.queryForList(SESSION_FIELDS+SESSION_FROM+" AND s.id=?",owner(auth),id,sessionId);
        if(rows.isEmpty())throw new ApiException(ErrorCode.NOT_FOUND,HttpStatus.NOT_FOUND,"Session not found");
        return rows.get(0);
    }

    @PostMapping("/{id}/sessions/{sessionId}/revoke")
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revokeSession(Authentication auth,@PathVariable UUID id,@PathVariable UUID sessionId,@RequestBody BlockRequest request){
        UUID merchant=owner(auth);
        if(request.reason()==null||request.reason().isBlank()||request.reason().length()>500)
            throw new ApiException(ErrorCode.VALIDATION_ERROR,HttpStatus.BAD_REQUEST,"Revocation reason required");
        var targets=jdbc.queryForList("SELECT user_id FROM user_sessions WHERE merchant_id=? AND device_id=? AND id=? FOR UPDATE",UUID.class,merchant,id,sessionId);
        if(targets.isEmpty())throw new ApiException(ErrorCode.NOT_FOUND,HttpStatus.NOT_FOUND,"Session not found");
        if(targets.get(0).equals(auth.getDetails()))throw new ApiException(ErrorCode.FORBIDDEN,HttpStatus.FORBIDDEN,"Use personal session management");
        int changed=jdbc.update("UPDATE user_sessions SET revoked_at=now() WHERE merchant_id=? AND device_id=? AND id=? AND revoked_at IS NULL AND expires_at>now()",merchant,id,sessionId);
        if(changed==1){
            jdbc.update("INSERT INTO security_audit_events(merchant_id,actor_user_id,target_user_id,event_type,resource_type,resource_id,reason) VALUES (?,?,?,'security.session_revoked','SESSION',?,?)",merchant,auth.getDetails(),targets.get(0),sessionId,request.reason().trim());
            notifyUser(merchant,targets.get(0),"security.session_revoked","Session revoked","A workspace owner revoked one of your sessions.");
        }
    }

    @PostMapping("/{id}/block")
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void block(Authentication auth,@PathVariable UUID id,@RequestBody BlockRequest request) {
        UUID merchant=owner(auth);
        if(request.reason()==null || request.reason().isBlank() || request.reason().length()>500)
            throw new ApiException(ErrorCode.VALIDATION_ERROR,HttpStatus.BAD_REQUEST,"Blocking reason required");
        var targets=jdbc.queryForList("SELECT user_id FROM user_devices WHERE merchant_id=? AND id=? FOR UPDATE",UUID.class,merchant,id);
        if(targets.size()!=1) throw missing();
        UUID target=targets.get(0);
        if(target.equals(auth.getDetails())) throw new ApiException(ErrorCode.FORBIDDEN,HttpStatus.FORBIDDEN,"Owner devices cannot be blocked here");
        int changed=jdbc.update("UPDATE user_devices SET blocked_at=now(),blocked_by=?,block_reason=? WHERE merchant_id=? AND id=? AND blocked_at IS NULL",auth.getDetails(),request.reason().trim(),merchant,id);
        jdbc.update("UPDATE user_sessions SET revoked_at=now() WHERE merchant_id=? AND device_id=? AND revoked_at IS NULL",merchant,id);
        if(changed==1) {
            audit(merchant,(UUID)auth.getDetails(),target,id,"security.device_blocked",request.reason().trim());
            notifyUser(merchant,target,"security.device_blocked","Device blocked","A workspace owner blocked one of your registered devices.");
        }
    }

    @PostMapping("/{id}/unblock")
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unblock(Authentication auth,@PathVariable UUID id) {
        UUID merchant=owner(auth);
        var targets=jdbc.queryForList("SELECT user_id FROM user_devices WHERE merchant_id=? AND id=? FOR UPDATE",UUID.class,merchant,id);
        if(targets.size()!=1) throw missing();
        int changed=jdbc.update("UPDATE user_devices SET blocked_at=NULL,blocked_by=NULL,block_reason=NULL WHERE merchant_id=? AND id=? AND blocked_at IS NOT NULL",merchant,id);
        if(changed==1) {
            audit(merchant,(UUID)auth.getDetails(),targets.get(0),id,"security.device_restored",null);
            notifyUser(merchant,targets.get(0),"security.device_restored","Device restored","A workspace owner restored one of your registered devices. Sign in again to use it.");
        }
    }

    private void audit(UUID merchant,UUID actor,UUID target,UUID device,String event,String reason) {
        jdbc.update("INSERT INTO security_audit_events(merchant_id,actor_user_id,target_user_id,event_type,resource_type,resource_id,reason) VALUES (?,?,?,?,'DEVICE',?,?)",merchant,actor,target,event,device,reason);
    }

    private void notifyUser(UUID merchant,UUID user,String event,String title,String message) {
        jdbc.update("INSERT INTO user_notifications(merchant_id,user_id,event_type,title,message) VALUES (?,?,?,?,?)",merchant,user,event,title,message);
    }
    private ApiException missing() {
        return new ApiException(ErrorCode.NOT_FOUND,HttpStatus.NOT_FOUND,"Device not found");
    }
}
