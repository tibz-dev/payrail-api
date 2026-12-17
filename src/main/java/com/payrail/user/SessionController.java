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
@RequestMapping("/api/v1/users/me")
public class SessionController {
    private final JdbcTemplate jdbc;
    public SessionController(JdbcTemplate jdbc) { this.jdbc=jdbc; }

    private UUID user(Authentication auth) {
        if(auth==null || !(auth.getDetails() instanceof UUID id))
            throw new ApiException(ErrorCode.UNAUTHORIZED,HttpStatus.UNAUTHORIZED,"User authentication required");
        return id;
    }

    @GetMapping("/devices")
    public List<Map<String,Object>> devices(Authentication auth) {
        return jdbc.queryForList("""
            SELECT d.id,d.display_name,d.created_at,d.last_seen_at,d.blocked_at
            FROM user_devices d JOIN merchants m ON m.id=d.merchant_id
            WHERE m.merchant_ref=? AND d.user_id=?
            ORDER BY d.last_seen_at DESC,d.id LIMIT 100
            """,auth.getName(),user(auth));
    }

    @GetMapping("/sessions")
    public List<Map<String,Object>> sessions(Authentication auth) {
        return jdbc.queryForList("""
            SELECT s.id,s.device_id,d.display_name,s.created_at,s.expires_at
            FROM user_sessions s JOIN user_devices d ON d.id=s.device_id
            JOIN merchants m ON m.id=s.merchant_id JOIN users u ON u.id=s.user_id
            WHERE m.merchant_ref=? AND s.user_id=? AND s.revoked_at IS NULL
            AND s.expires_at>now() AND d.blocked_at IS NULL AND s.credential_version=u.credential_version
            ORDER BY s.created_at DESC,s.id LIMIT 100
            """,auth.getName(),user(auth));
    }

    public record CurrentSession(UUID sessionId) {}
    @GetMapping("/sessions/current")
    public CurrentSession currentSession(Authentication auth,jakarta.servlet.http.HttpServletRequest request){
        user(auth);
        return new CurrentSession((UUID)request.getAttribute("payrail.currentSessionId"));
    }

    public record Page(List<Map<String,Object>> items,long total) {}
    private static final String DEVICES=" FROM user_devices d JOIN merchants m ON m.id=d.merchant_id WHERE m.merchant_ref=? AND d.user_id=?";
    private static final String DEVICE_FIELDS="SELECT d.id,d.display_name,d.created_at,d.last_seen_at,d.blocked_at";
    private static final String SESSIONS=" FROM user_sessions s JOIN user_devices d ON d.id=s.device_id AND d.merchant_id=s.merchant_id AND d.user_id=s.user_id JOIN merchants m ON m.id=s.merchant_id JOIN users u ON u.id=s.user_id WHERE m.merchant_ref=? AND s.user_id=?";
    private static final String SESSION_FIELDS="""
        SELECT s.id,s.device_id,d.display_name,s.created_at,s.expires_at,s.revoked_at,
        CASE WHEN s.revoked_at IS NOT NULL THEN 'REVOKED'
        WHEN s.expires_at<=now() THEN 'EXPIRED'
        WHEN d.blocked_at IS NOT NULL OR s.credential_version<>u.credential_version THEN 'INVALIDATED'
        ELSE 'UNEXPIRED' END AS status
        """;
    private Page page(Authentication auth,String fields,String from,String order,int offset,int limit){
        if(offset<0||offset>100000||limit<1||limit>100)throw new ApiException(ErrorCode.VALIDATION_ERROR,HttpStatus.BAD_REQUEST,"Invalid pagination");
        UUID uid=user(auth);
        Long total=jdbc.queryForObject("SELECT count(*)"+from,Long.class,auth.getName(),uid);
        return new Page(jdbc.queryForList(fields+from+order+" LIMIT ? OFFSET ?",auth.getName(),uid,limit,offset),total==null?0:total);
    }
    private Map<String,Object> detail(Authentication auth,String fields,String from,String idColumn,UUID id){
        UUID uid=user(auth);
        var rows=jdbc.queryForList(fields+from+" AND "+idColumn+"=?",auth.getName(),uid,id);
        if(rows.isEmpty())throw new ApiException(ErrorCode.NOT_FOUND,HttpStatus.NOT_FOUND,"Record not found");
        return rows.get(0);
    }
    @GetMapping("/devices/page")
    @Transactional(readOnly=true,isolation=org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
    public Page devicePage(Authentication auth,@RequestParam(defaultValue="0") int offset,@RequestParam(defaultValue="25") int limit){
        return page(auth,DEVICE_FIELDS,DEVICES," ORDER BY d.last_seen_at DESC,d.id DESC",offset,limit);
    }
    @GetMapping("/devices/{id}")
    public Map<String,Object> deviceDetails(Authentication auth,@PathVariable UUID id){
        return detail(auth,DEVICE_FIELDS,DEVICES,"d.id",id);
    }
    @GetMapping("/sessions/page")
    @Transactional(readOnly=true,isolation=org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
    public Page sessionPage(Authentication auth,@RequestParam(defaultValue="0") int offset,@RequestParam(defaultValue="25") int limit){
        return page(auth,SESSION_FIELDS,SESSIONS," ORDER BY s.created_at DESC,s.id DESC",offset,limit);
    }
    @GetMapping("/sessions/{id}")
    public Map<String,Object> sessionDetails(Authentication auth,@PathVariable UUID id){
        return detail(auth,SESSION_FIELDS,SESSIONS,"s.id",id);
    }

    @DeleteMapping("/sessions/{id}")
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revoke(Authentication auth,@PathVariable UUID id) {
        int changed=jdbc.update("""
            UPDATE user_sessions s SET revoked_at=now()
            FROM merchants m WHERE m.id=s.merchant_id AND m.merchant_ref=? AND s.user_id=? AND s.id=? AND s.revoked_at IS NULL
            """,auth.getName(),user(auth),id);
        if(changed==0 && !Boolean.TRUE.equals(jdbc.queryForObject("""
            SELECT EXISTS(SELECT 1 FROM user_sessions s JOIN merchants m ON m.id=s.merchant_id
            WHERE m.merchant_ref=? AND s.user_id=? AND s.id=?)
            """,Boolean.class,auth.getName(),user(auth),id)))
            throw new ApiException(ErrorCode.NOT_FOUND,HttpStatus.NOT_FOUND,"Session not found");
        if(changed==1) notifyUser(auth,"security.session_revoked","Session revoked","One of your workspace sessions was revoked.");
    }

    @PostMapping("/sessions/revoke-all")
    @Transactional
    public Map<String,Integer> revokeAll(Authentication auth) {
        UUID id=user(auth);
        jdbc.queryForObject("SELECT id FROM users WHERE id=? FOR UPDATE",UUID.class,id);
        int changed=jdbc.update("""
            UPDATE user_sessions s SET revoked_at=now()
            FROM merchants m WHERE m.id=s.merchant_id AND m.merchant_ref=? AND s.user_id=? AND s.revoked_at IS NULL
            """,auth.getName(),id);
        if(changed>0) notifyUser(auth,"security.sessions_revoked","Sessions revoked","Your workspace sessions were revoked.");
        return Map.of("affected",changed);
    }
    private void notifyUser(Authentication auth,String event,String title,String message) {
        jdbc.update("""
            INSERT INTO user_notifications(merchant_id,user_id,event_type,title,message)
            SELECT id,?,?,?,? FROM merchants WHERE merchant_ref=?
            """,user(auth),event,title,message,auth.getName());
    }
}
