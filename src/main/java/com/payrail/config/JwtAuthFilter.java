package com.payrail.config;

import com.payrail.auth.JwtTokenProvider;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.ArrayList;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtTokenProvider jwtTokenProvider;

    private final JdbcTemplate jdbc;
    @org.springframework.beans.factory.annotation.Value("${payrail.identity.team-access-enabled:false}")
    private boolean teamAccessEnabled;
    @org.springframework.beans.factory.annotation.Value("${payrail.identity.sessions-enabled:false}")
    private boolean sessionsEnabled;

    public JwtAuthFilter(JwtTokenProvider jwtTokenProvider, JdbcTemplate jdbc) {
        this.jwtTokenProvider = jwtTokenProvider;
        this.jdbc = jdbc;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {

        String header = request.getHeader("Authorization");

        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7).trim();

            if (jwtTokenProvider.isValid(token)) {
                String merchantRef = jwtTokenProvider.getMerchantRef(token);

                UUID userId;
                long credentialVersion;
                try {
                    userId = jwtTokenProvider.getUserId(token);
                    credentialVersion = jwtTokenProvider.getCredentialVersion(token);
                } catch (RuntimeException e) {
                    response.sendError(401, "Invalid user identity");
                    return;
                }
                Boolean active = jdbc.queryForObject("""
                    SELECT EXISTS (
                        SELECT 1 FROM merchant_memberships mm
                        JOIN merchants m ON m.id = mm.merchant_id
                        JOIN users u ON u.id = mm.user_id
                        WHERE m.merchant_ref = ? AND mm.user_id = ?
                        AND mm.status = 'ACTIVE' AND (m.user_id = mm.user_id OR ?)
                        AND mm.removed_at IS NULL
                        AND u.credential_version = ? AND NOT u.password_change_required
                        AND NOT EXISTS (
                            SELECT 1 FROM membership_restrictions r
                            WHERE r.merchant_id = mm.merchant_id AND r.user_id = mm.user_id
                              AND r.revoked_at IS NULL
                              AND (r.expires_at IS NULL OR r.expires_at > now())
                        )
                    )
                    """, Boolean.class, merchantRef, userId, teamAccessEnabled, credentialVersion);
                if (!Boolean.TRUE.equals(active)) {
                    response.sendError(401, "Inactive or unsupported membership");
                    return;
                }

                UUID sid;
                try { sid=jwtTokenProvider.getSessionId(token); }
                catch(RuntimeException e) { response.sendError(401,"Invalid session"); return; }
                if (sessionsEnabled || sid != null) {
                    if (sid == null || !Boolean.TRUE.equals(jdbc.queryForObject("""
                        SELECT EXISTS (
                            SELECT 1 FROM user_sessions s
                            JOIN user_devices d ON d.id=s.device_id AND d.merchant_id=s.merchant_id AND d.user_id=s.user_id
                            JOIN merchants m ON m.id=s.merchant_id
                            WHERE s.id=? AND m.merchant_ref=? AND s.user_id=? AND s.credential_version=?
                            AND s.revoked_at IS NULL AND s.expires_at>now() AND d.blocked_at IS NULL
                        )
                        """,Boolean.class,sid,merchantRef,userId,credentialVersion))) {
                        response.sendError(401,"Inactive session");
                        return;
                    }
                }

                var authorities = new ArrayList<SimpleGrantedAuthority>();
                authorities.add(new SimpleGrantedAuthority("JWT"));
                jdbc.queryForList("""
                    SELECT DISTINCT rp.permission_code
                    FROM merchant_membership_roles mr
                    JOIN merchant_role_permissions rp
                      ON rp.merchant_id = mr.merchant_id AND rp.role_id = mr.role_id
                    JOIN merchant_memberships mm
                      ON mm.merchant_id = mr.merchant_id AND mm.user_id = mr.user_id
                    JOIN merchants m ON m.id = mr.merchant_id
                    WHERE m.merchant_ref = ? AND mr.user_id = ? AND mm.status = 'ACTIVE'
                    """, String.class, merchantRef, userId)
                    .forEach(permission -> authorities.add(new SimpleGrantedAuthority(permission)));
                var authentication = new UsernamePasswordAuthenticationToken(
                        merchantRef, null, authorities
                );
                authentication.setDetails(userId);
                if (sid != null) request.setAttribute("payrail.currentSessionId", sid);
                SecurityContextHolder.getContext().setAuthentication(authentication);
            }
        }

        chain.doFilter(request, response);
    }
}