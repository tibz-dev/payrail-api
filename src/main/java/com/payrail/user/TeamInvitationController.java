package com.payrail.user;

import com.payrail.common.error.ApiException;
import com.payrail.auth.CredentialTokenIssuer;
import com.payrail.common.error.ErrorCode;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.util.*;
import java.security.SecureRandom;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;

@RestController
public class TeamInvitationController {
    private final JdbcTemplate jdbc;
    private final PasswordEncoder encoder;
    private final CredentialTokenIssuer issuer;
    private final SecureRandom random = new SecureRandom();

    public TeamInvitationController(JdbcTemplate jdbc, PasswordEncoder encoder, CredentialTokenIssuer issuer) {
        this.jdbc = jdbc;
        this.encoder = encoder;
        this.issuer = issuer;
    }

    public record InviteRequest(String email, UUID roleId) {}
    public record InviteResponse(UUID userId) {}
    public record AcceptRequest(String token, String password) {}
    public record Accepted(UUID userId) {}

    @PostMapping("/api/v1/merchant/users/invite")
    @Transactional
    public InviteResponse invite(Authentication auth, @RequestBody InviteRequest request) {
        if (!(auth.getDetails() instanceof UUID actor)) throw invalid();
        if (request.email() == null || request.email().length() > 255 ||
            !request.email().matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$") || request.roleId() == null) throw invalid();
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        var merchants = jdbc.queryForList("SELECT id FROM merchants WHERE merchant_ref = ? AND user_id = ? FOR UPDATE",
            UUID.class, auth.getName(), actor);
        if (merchants.size() != 1) throw invalid();
        UUID merchant = merchants.get(0);
        var roles = jdbc.queryForList("SELECT id FROM merchant_roles WHERE merchant_id = ? AND id = ? AND name <> 'OWNER'",
            UUID.class, merchant, request.roleId());
        if (roles.size() != 1) throw invalid();
        if (Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM users WHERE lower(email) = ?)",Boolean.class,email))) {
            throw new ApiException(ErrorCode.EMAIL_ALREADY_EXISTS,HttpStatus.CONFLICT,"Existing accounts require authenticated acceptance");
        }
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String unusable = encoder.encode(Base64.getUrlEncoder().withoutPadding().encodeToString(bytes));
        UUID user = jdbc.queryForObject("""
            INSERT INTO users(email,password_hash,password_change_required,created_at,updated_at)
            VALUES (?,?,true,now(),now()) RETURNING id
            """,UUID.class,email,unusable);
        jdbc.update("INSERT INTO merchant_memberships (merchant_id,user_id) VALUES (?,?)",merchant,user);
        jdbc.update("INSERT INTO merchant_membership_roles (merchant_id,user_id,role_id) VALUES (?,?,?)",merchant,user,request.roleId());
        issuer.issue(user,0L,true);
        return new InviteResponse(user);
    }

    @PostMapping("/api/v1/auth/invitations/accept")
    @Transactional
    public Accepted accept(@RequestBody AcceptRequest request) {
        if (request.token() == null || !request.token().matches("[A-Za-z0-9_-]{43}") ||
            request.password() == null || request.password().length() < 12 ||
            request.password().getBytes(StandardCharsets.UTF_8).length > 72) throw invalid();
        var rows = jdbc.query("""
            SELECT i.id, i.merchant_id, i.email, i.role_id
            FROM merchant_invitations i JOIN merchant_roles r
              ON r.merchant_id = i.merchant_id AND r.id = i.role_id
            WHERE i.token_hash = ? AND i.accepted_at IS NULL AND i.revoked_at IS NULL
              AND i.expires_at > now() AND r.name <> 'OWNER'
            FOR UPDATE OF i
            """, (rs,n) -> new Invitation(rs.getObject("id",UUID.class),rs.getObject("merchant_id",UUID.class),
                rs.getString("email"),rs.getObject("role_id",UUID.class)), hash(request.token()));
        if (rows.size() != 1) throw invalid();
        var invitation = rows.get(0);
        if (Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM users WHERE lower(email) = ?)",Boolean.class,invitation.email()))) {
            throw new ApiException(ErrorCode.EMAIL_ALREADY_EXISTS,HttpStatus.CONFLICT,"Existing accounts require a separate authenticated acceptance flow");
        }
        UUID user = jdbc.queryForObject("INSERT INTO users (email,password_hash,created_at,updated_at) VALUES (?,?,now(),now()) RETURNING id",
            UUID.class, invitation.email(), encoder.encode(request.password()));
        jdbc.update("INSERT INTO merchant_memberships (merchant_id,user_id) VALUES (?,?)",invitation.merchant(),user);
        jdbc.update("INSERT INTO merchant_membership_roles (merchant_id,user_id,role_id) VALUES (?,?,?)",invitation.merchant(),user,invitation.role());
        jdbc.update("UPDATE merchant_invitations SET accepted_at = now() WHERE id = ?",invitation.id());
        return new Accepted(user);
    }

    private record Invitation(UUID id, UUID merchant, String email, UUID role) {}
    private String hash(String token) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8))); }
        catch (java.security.NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }
    private ApiException invalid() {
        return new ApiException(ErrorCode.VALIDATION_ERROR,HttpStatus.BAD_REQUEST,"Invalid invitation request");
    }
}
