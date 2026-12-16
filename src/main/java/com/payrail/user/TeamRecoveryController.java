package com.payrail.user;

import com.payrail.auth.CredentialTokenIssuer;
import com.payrail.common.error.ApiException;
import com.payrail.common.error.ErrorCode;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/merchant/users")
public class TeamRecoveryController {
    private final JdbcTemplate jdbc;
    private final CredentialTokenIssuer issuer;
    public TeamRecoveryController(JdbcTemplate jdbc, CredentialTokenIssuer issuer) {
        this.jdbc=jdbc; this.issuer=issuer;
    }

    @PostMapping("/{id}/request-password-reset")
    @ResponseStatus(HttpStatus.ACCEPTED)
    @Transactional
    public void request(Authentication auth, @PathVariable UUID id) {
        if (!(auth.getDetails() instanceof UUID actor) || actor.equals(id)) throw forbidden();
        var merchants=jdbc.queryForList("SELECT id FROM merchants WHERE merchant_ref=? AND user_id=? FOR UPDATE",UUID.class,auth.getName(),actor);
        if(merchants.size()!=1) throw forbidden();
        UUID merchant=merchants.get(0);
        var users=jdbc.queryForList("""
            SELECT u.credential_version,u.password_change_required
            FROM users u JOIN merchant_memberships mm ON mm.user_id=u.id
            WHERE mm.merchant_id=? AND u.id=? AND mm.removed_at IS NULL
            FOR UPDATE OF u
            """,merchant,id);
        if(users.size()!=1) throw forbidden();
        Integer recent=jdbc.queryForObject("""
            SELECT count(*)::integer FROM user_credential_tokens
            WHERE user_id=? AND created_at>now()-interval '15 minutes'
            """,Integer.class,id);
        if(recent!=null && recent>=3) return;
        var row=users.get(0);
        issuer.issue(id,((Number)row.get("credential_version")).longValue(),Boolean.TRUE.equals(row.get("password_change_required")));
        jdbc.update("""
            INSERT INTO user_notifications(merchant_id,user_id,event_type,title,message)
            VALUES (?,?,'security.recovery_requested','Recovery requested','Your workspace owner requested an account recovery email.')
            """,merchant,id);
    }

    private ApiException forbidden() {
        return new ApiException(ErrorCode.FORBIDDEN,HttpStatus.FORBIDDEN,"Recovery request not permitted");
    }
}
