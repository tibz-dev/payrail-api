package com.payrail.user;

import com.payrail.common.error.ApiException;
import com.payrail.common.error.ErrorCode;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;
import java.util.List;
import java.util.Map;
import java.util.ArrayList;
import java.time.Instant;

@RestController
@RequestMapping("/api/v1/merchant/audit-logs")
public class AuditLogController {
    private final JdbcTemplate jdbc;
    public AuditLogController(JdbcTemplate jdbc) { this.jdbc=jdbc; }
    private static final String BASE="""
        SELECT a.id,a.actor_user_id,a.target_user_id,a.event_type,a.resource_type,a.resource_id,a.reason,a.created_at
        FROM security_audit_events a JOIN merchants m ON m.id=a.merchant_id
        WHERE m.merchant_ref=?
        """;
    @GetMapping
    public List<Map<String,Object>> list(Authentication auth,
        @RequestParam(required=false) String eventType,
        @RequestParam(required=false) UUID actorUserId,
        @RequestParam(required=false) UUID targetUserId,
        @RequestParam(required=false) Instant from,
        @RequestParam(required=false) Instant to,
        @RequestParam(defaultValue="50") int limit,
        @RequestParam(defaultValue="0") int offset) {
        if(limit<1 || limit>100 || offset<0 || offset>10000 || (from!=null && to!=null && !from.isBefore(to)))
            throw new ApiException(ErrorCode.VALIDATION_ERROR,HttpStatus.BAD_REQUEST,"Invalid pagination or date range");
        StringBuilder sql=new StringBuilder(BASE);
        List<Object> args=new ArrayList<>();
        args.add(auth.getName());
        if(eventType!=null) { sql.append(" AND a.event_type=?"); args.add(eventType); }
        if(actorUserId!=null) { sql.append(" AND a.actor_user_id=?"); args.add(actorUserId); }
        if(targetUserId!=null) { sql.append(" AND a.target_user_id=?"); args.add(targetUserId); }
        if(from!=null) { sql.append(" AND a.created_at>=?"); args.add(java.sql.Timestamp.from(from)); }
        if(to!=null) { sql.append(" AND a.created_at<?"); args.add(java.sql.Timestamp.from(to)); }
        sql.append(" ORDER BY a.created_at DESC,a.id DESC LIMIT ? OFFSET ?");
        args.add(limit); args.add(offset);
        return jdbc.queryForList(sql.toString(),args.toArray());
    }
    public record Page(List<Map<String,Object>> items,long total) {}
    @GetMapping("/page")
    @org.springframework.transaction.annotation.Transactional(readOnly=true,isolation=org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
    public Page page(Authentication auth,@RequestParam(required=false) String eventType,
        @RequestParam(required=false) UUID actorUserId,@RequestParam(required=false) UUID targetUserId,
        @RequestParam(required=false) Instant from,@RequestParam(required=false) Instant to,
        @RequestParam(defaultValue="25") int limit,@RequestParam(defaultValue="0") int offset){
        if(limit<1||limit>100||offset<0||offset>100000||(eventType!=null&&eventType.length()>120)||(from!=null&&to!=null&&!from.isBefore(to)))
            throw new ApiException(ErrorCode.VALIDATION_ERROR,HttpStatus.BAD_REQUEST,"Invalid filters or pagination");
        StringBuilder scope=new StringBuilder(" FROM security_audit_events a JOIN merchants m ON m.id=a.merchant_id WHERE m.merchant_ref=?");
        List<Object> args=new ArrayList<>();args.add(auth.getName());
        if(eventType!=null){scope.append(" AND a.event_type=?");args.add(eventType);}
        if(actorUserId!=null){scope.append(" AND a.actor_user_id=?");args.add(actorUserId);}
        if(targetUserId!=null){scope.append(" AND a.target_user_id=?");args.add(targetUserId);}
        if(from!=null){scope.append(" AND a.created_at>=?");args.add(java.sql.Timestamp.from(from));}
        if(to!=null){scope.append(" AND a.created_at<?");args.add(java.sql.Timestamp.from(to));}
        Long total=jdbc.queryForObject("SELECT count(*)"+scope,Long.class,args.toArray());
        args.add(limit);args.add(offset);
        return new Page(jdbc.queryForList("SELECT a.id,a.actor_user_id,a.target_user_id,a.event_type,a.resource_type,a.resource_id,a.reason,a.created_at"+scope+" ORDER BY a.created_at DESC,a.id DESC LIMIT ? OFFSET ?",args.toArray()),total==null?0:total);
    }
    @GetMapping("/{id}")
    public Map<String,Object> detail(Authentication auth,@PathVariable UUID id) {
        var rows=jdbc.queryForList(BASE+" AND a.id=?",auth.getName(),id);
        if(rows.size()!=1) throw new ApiException(ErrorCode.NOT_FOUND,HttpStatus.NOT_FOUND,"Audit event not found");
        return rows.get(0);
    }
}
