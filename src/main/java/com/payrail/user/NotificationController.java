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
@RequestMapping("/api/v1/notifications")
public class NotificationController {
    private final JdbcTemplate jdbc;
    public NotificationController(JdbcTemplate jdbc) { this.jdbc=jdbc; }

    private UUID recipient(Authentication auth) {
        if(auth==null || !(auth.getDetails() instanceof UUID id))
            throw new ApiException(ErrorCode.UNAUTHORIZED,HttpStatus.UNAUTHORIZED,"User authentication required");
        return id;
    }

    @GetMapping
    public List<Map<String,Object>> inbox(Authentication auth,
        @RequestParam(defaultValue="50") int limit,
        @RequestParam(defaultValue="0") int offset,
        @RequestParam(defaultValue="false") boolean unreadOnly) {
        if(limit<1 || limit>100 || offset<0 || offset>10000)
            throw new ApiException(ErrorCode.VALIDATION_ERROR,HttpStatus.BAD_REQUEST,"Invalid pagination");
        return jdbc.queryForList("""
            SELECT n.id,n.event_type,n.title,n.message,n.created_at,n.read_at
            FROM user_notifications n JOIN merchants m ON m.id=n.merchant_id
            WHERE m.merchant_ref=? AND n.user_id=? AND (NOT ? OR n.read_at IS NULL)
            ORDER BY n.created_at DESC,n.id DESC LIMIT ? OFFSET ?
            """,auth.getName(),recipient(auth),unreadOnly,limit,offset);
    }

    @GetMapping("/unread-count")
    public Map<String,Long> unreadCount(Authentication auth) {
        return Map.of("count",jdbc.queryForObject("""
            SELECT count(*) FROM user_notifications n JOIN merchants m ON m.id=n.merchant_id
            WHERE m.merchant_ref=? AND n.user_id=? AND n.read_at IS NULL
            """,Long.class,auth.getName(),recipient(auth)));
    }

    @PatchMapping("/{id}/read")
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void read(Authentication auth,@PathVariable UUID id) {
        int changed=jdbc.update("""
            UPDATE user_notifications n SET read_at=COALESCE(n.read_at,now())
            FROM merchants m WHERE m.id=n.merchant_id AND m.merchant_ref=? AND n.user_id=? AND n.id=?
            """,auth.getName(),recipient(auth),id);
        if(changed!=1) throw new ApiException(ErrorCode.NOT_FOUND,HttpStatus.NOT_FOUND,"Notification not found");
    }

    @PostMapping("/read-all")
    @Transactional
    public Map<String,Integer> readAll(Authentication auth) {
        return Map.of("affected",jdbc.update("""
            UPDATE user_notifications n SET read_at=now()
            FROM merchants m WHERE m.id=n.merchant_id AND m.merchant_ref=? AND n.user_id=? AND n.read_at IS NULL
            """,auth.getName(),recipient(auth)));
    }
}
