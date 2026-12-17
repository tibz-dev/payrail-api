package com.payrail.user;

import com.payrail.common.error.ApiException;
import com.payrail.common.error.ErrorCode;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/v1/merchant/users")
public class MerchantUserReadController {
    private final JdbcTemplate jdbc;
    public MerchantUserReadController(JdbcTemplate jdbc) { this.jdbc = jdbc; }
    public record Item(UUID userId, String email, String status, boolean owner, boolean restricted, boolean activationRequired) {}
    public record Page(List<Item> items, long total) {}
    public record Details(Item user, List<String> roles) {}
    private static final String FROM = """
        FROM merchant_memberships mm JOIN users u ON u.id=mm.user_id
        JOIN merchants m ON m.id=mm.merchant_id
        WHERE m.merchant_ref=? AND mm.removed_at IS NULL
        """;
    private static final String RESTRICTED = """
        EXISTS (SELECT 1 FROM membership_restrictions r WHERE r.merchant_id=mm.merchant_id
          AND r.user_id=mm.user_id AND r.revoked_at IS NULL AND (r.expires_at IS NULL OR r.expires_at>now()))
        """;
    private static final String SELECT = "SELECT u.id,u.email,mm.status,(m.user_id=u.id) AS owner,u.password_change_required,"+RESTRICTED+" AS restricted ";
    private Item item(java.sql.ResultSet rs,int row) throws java.sql.SQLException {
        return new Item(rs.getObject("id",UUID.class),rs.getString("email"),rs.getString("status"),rs.getBoolean("owner"),rs.getBoolean("restricted"),rs.getBoolean("password_change_required"));
    }
    @GetMapping("/page")
    @Transactional(readOnly=true,isolation=Isolation.REPEATABLE_READ)
    public Page page(Authentication auth,@RequestParam(defaultValue="0") int offset,
                     @RequestParam(defaultValue="25") int limit,@RequestParam(defaultValue="") String search,
                     @RequestParam(defaultValue="") String status,@RequestParam(defaultValue="all") String restriction) {
        if(offset<0 || offset>100000 || limit<1 || limit>100 || search.length()>100 ||
           !Set.of("","ACTIVE","DISABLED").contains(status) || !Set.of("all","restricted","unrestricted").contains(restriction))
            throw new ApiException(ErrorCode.VALIDATION_ERROR,HttpStatus.BAD_REQUEST,"Invalid user query");
        String where=FROM;
        List<Object> args=new ArrayList<>(); args.add(auth.getName());
        if(!search.isBlank()){where+=" AND strpos(lower(u.email),lower(?))>0";args.add(search.trim());}
        if(!status.isEmpty()){where+=" AND mm.status=?";args.add(status);}
        if(!restriction.equals("all"))where+=" AND "+(restriction.equals("unrestricted")?"NOT ":"")+RESTRICTED;
        Long total=jdbc.queryForObject("SELECT count(*) "+where,Long.class,args.toArray());
        args.add(limit);args.add(offset);
        return new Page(jdbc.query(SELECT+where+" ORDER BY u.email,u.id LIMIT ? OFFSET ?",this::item,args.toArray()),total==null?0:total);
    }
    @GetMapping("/{id}")
    @Transactional(readOnly=true,isolation=Isolation.REPEATABLE_READ)
    public Details details(Authentication auth,@PathVariable UUID id) {
        var users=jdbc.query(SELECT+FROM+" AND u.id=?",this::item,auth.getName(),id);
        if(users.isEmpty())throw new ApiException(ErrorCode.NOT_FOUND,HttpStatus.NOT_FOUND,"Membership not found");
        var roles=jdbc.queryForList("""
            SELECT r.name FROM merchant_membership_roles mr JOIN merchant_roles r ON r.merchant_id=mr.merchant_id AND r.id=mr.role_id
            JOIN merchants m ON m.id=mr.merchant_id WHERE m.merchant_ref=? AND mr.user_id=? ORDER BY r.name
            """,String.class,auth.getName(),id);
        return new Details(users.get(0),roles);
    }

    public record Restriction(UUID id,String kind,String reason,java.time.Instant createdAt,java.time.Instant expiresAt,java.time.Instant revokedAt,UUID revokedBy,UUID actorUserId,String status) {}
    public record RestrictionPage(List<Restriction> items,long total) {}
    private static java.time.Instant instant(java.sql.ResultSet rs,String name) throws java.sql.SQLException {
        var value=rs.getTimestamp(name);return value==null?null:value.toInstant();
    }
    @GetMapping("/{id}/restrictions")
    @Transactional(readOnly=true,isolation=Isolation.REPEATABLE_READ)
    public RestrictionPage restrictions(Authentication auth,@PathVariable UUID id,@RequestParam(defaultValue="0") int offset,@RequestParam(defaultValue="25") int limit){
        if(offset<0||offset>100000||limit<1||limit>100)throw new ApiException(ErrorCode.VALIDATION_ERROR,HttpStatus.BAD_REQUEST,"Invalid pagination");
        var members=jdbc.queryForList("SELECT mm.merchant_id "+FROM+" AND u.id=?",UUID.class,auth.getName(),id);
        if(members.isEmpty())throw new ApiException(ErrorCode.NOT_FOUND,HttpStatus.NOT_FOUND,"Membership not found");
        UUID merchant=members.get(0);
        String where=" FROM membership_restrictions WHERE merchant_id=? AND user_id=?";
        Long total=jdbc.queryForObject("SELECT count(*)"+where,Long.class,merchant,id);
        var items=jdbc.query("SELECT *, CASE WHEN revoked_at IS NOT NULL THEN 'REVOKED' WHEN expires_at<=now() THEN 'EXPIRED' ELSE 'ACTIVE' END AS restriction_status"+where+" ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?",(rs,row)->new Restriction(rs.getObject("id",UUID.class),rs.getString("kind"),rs.getString("reason"),instant(rs,"created_at"),instant(rs,"expires_at"),instant(rs,"revoked_at"),rs.getObject("revoked_by",UUID.class),rs.getObject("actor_user_id",UUID.class),rs.getString("restriction_status")),merchant,id,limit,offset);
        return new RestrictionPage(items,total==null?0:total);
    }
}
