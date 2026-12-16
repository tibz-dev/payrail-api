package com.payrail.user;

import com.payrail.common.error.ApiException;
import com.payrail.common.error.ErrorCode;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.time.Instant;
import java.sql.Timestamp;
import java.util.*;

@RestController
@RequestMapping("/api/v1/merchant/users")
public class MerchantTeamController {
    private final JdbcTemplate jdbc;
    public MerchantTeamController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public record BulkRequest(List<UUID> userIds, String reason, Instant expiresAt) {}
    public record RestrictionRequest(String reason, Instant expiresAt) {}
    public record Result(int affected) {}

    @GetMapping
    public List<Map<String,Object>> list(Authentication auth) {
        return jdbc.queryForList("""
            SELECT u.id AS user_id, u.email, mm.status, mm.removed_at,
              (m.user_id = u.id) AS owner,
              EXISTS (SELECT 1 FROM membership_restrictions r
                WHERE r.merchant_id = mm.merchant_id AND r.user_id = mm.user_id
                AND r.revoked_at IS NULL AND (r.expires_at IS NULL OR r.expires_at > now())) AS restricted
            FROM merchant_memberships mm JOIN users u ON u.id = mm.user_id
            JOIN merchants m ON m.id = mm.merchant_id
            WHERE m.merchant_ref = ? AND mm.removed_at IS NULL
            ORDER BY u.email, u.id LIMIT 100
            """, auth.getName());
    }

    @PostMapping("/bulk-delete")
    @Transactional
    public Result remove(Authentication auth, @RequestBody BulkRequest request) {
        return mutate(auth, request, "REMOVE");
    }

    @PostMapping("/bulk-block")
    @Transactional
    public Result blockBulk(Authentication auth, @RequestBody BulkRequest request) {
        return mutate(auth, request, "BLOCK");
    }

    @PostMapping("/{id}/block")
    @Transactional
    public Result block(Authentication auth, @PathVariable UUID id, @RequestBody RestrictionRequest request) {
        return mutate(auth, new BulkRequest(List.of(id), request.reason(), request.expiresAt()), "BLOCK");
    }

    @PostMapping("/{id}/ban")
    @Transactional
    public Result ban(Authentication auth, @PathVariable UUID id, @RequestBody RestrictionRequest request) {
        return mutate(auth, new BulkRequest(List.of(id), request.reason(), request.expiresAt()), "BAN");
    }

    @PostMapping("/{id}/unblock")
    @Transactional
    public Result unblock(Authentication auth, @PathVariable UUID id, @RequestBody RestrictionRequest request) {
        return mutate(auth, new BulkRequest(List.of(id), request.reason(), request.expiresAt()), "RESTORE");
    }

    private Result mutate(Authentication auth, BulkRequest request, String action) {
        if (!(auth.getDetails() instanceof UUID actor)) throw forbidden();
        if (request.userIds() == null || request.userIds().isEmpty() || request.userIds().size() > 100
            || request.userIds().stream().anyMatch(Objects::isNull) || new HashSet<>(request.userIds()).size() != request.userIds().size()
            || request.reason() == null || request.reason().isBlank() || request.reason().length() > 500
            || (request.expiresAt() != null && (!action.equals("BLOCK") || !request.expiresAt().isAfter(Instant.now())))) {
            throw new ApiException(ErrorCode.VALIDATION_ERROR, HttpStatus.BAD_REQUEST, "Invalid targets, reason or expiry");
        }
        var merchants = jdbc.queryForList("SELECT id FROM merchants WHERE merchant_ref = ? AND user_id = ? FOR UPDATE",
            UUID.class, auth.getName(), actor);
        if (merchants.size() != 1) throw forbidden();
        UUID merchant = merchants.get(0);
        for (UUID target : request.userIds()) {
            if (target.equals(actor)) throw forbidden();
            var found = jdbc.queryForList("""
                SELECT user_id FROM merchant_memberships
                WHERE merchant_id = ? AND user_id = ? AND removed_at IS NULL FOR UPDATE
                """, UUID.class, merchant, target);
            if (found.size() != 1) throw new ApiException(ErrorCode.NOT_FOUND, HttpStatus.NOT_FOUND, "Membership not found");
        }
        for (UUID target : request.userIds()) {
            if (action.equals("REMOVE")) {
                jdbc.update("UPDATE merchant_memberships SET removed_at = now(), status = 'DISABLED', updated_at = now() WHERE merchant_id = ? AND user_id = ?", merchant, target);
            } else if (action.equals("RESTORE")) {
                jdbc.update("UPDATE membership_restrictions SET revoked_at = now(), revoked_by = ? WHERE merchant_id = ? AND user_id = ? AND revoked_at IS NULL", actor, merchant, target);
            } else {
                jdbc.update("""
                    INSERT INTO membership_restrictions (merchant_id,user_id,actor_user_id,kind,reason,expires_at)
                    VALUES (?,?,?,?,?,?)
                    """, merchant,target,actor,action,request.reason(),request.expiresAt()==null?null:Timestamp.from(request.expiresAt()));
            }
            if (!action.equals("RESTORE")) jdbc.update("UPDATE user_sessions SET revoked_at=now() WHERE merchant_id=? AND user_id=? AND revoked_at IS NULL",merchant,target);
            jdbc.update("INSERT INTO security_audit_events(merchant_id,actor_user_id,target_user_id,event_type,resource_type,resource_id,reason) VALUES (?,?,?,?,'MEMBERSHIP',?,?)",merchant,actor,target,"membership."+action.toLowerCase(Locale.ROOT),target,request.reason().trim());
            jdbc.update("""
                INSERT INTO user_notifications (merchant_id,user_id,event_type,title,message)
                VALUES (?,?,?,?,?)
                """, merchant,target,"membership."+action.toLowerCase(Locale.ROOT),"Workspace access updated","An administrator updated your workspace access.");
        }
        return new Result(request.userIds().size());
    }

    private ApiException forbidden() {
        return new ApiException(ErrorCode.FORBIDDEN,HttpStatus.FORBIDDEN,"Operation not permitted");
    }
}
