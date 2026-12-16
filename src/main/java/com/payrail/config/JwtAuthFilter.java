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
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtTokenProvider jwtTokenProvider;

    private final JdbcTemplate jdbc;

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
                try {
                    userId = jwtTokenProvider.getUserId(token);
                } catch (IllegalArgumentException | NullPointerException e) {
                    response.sendError(401, "Invalid user identity");
                    return;
                }
                Boolean active = jdbc.queryForObject("""
                    SELECT EXISTS (
                        SELECT 1 FROM merchant_memberships mm
                        JOIN merchants m ON m.id = mm.merchant_id
                        WHERE m.merchant_ref = ? AND mm.user_id = ?
                        AND mm.status = 'ACTIVE' AND m.user_id = mm.user_id
                    )
                    """, Boolean.class, merchantRef, userId);
                if (!Boolean.TRUE.equals(active)) {
                    response.sendError(401, "Inactive or unsupported membership");
                    return;
                }

                var authentication = new UsernamePasswordAuthenticationToken(
                        merchantRef, null, List.of(new SimpleGrantedAuthority("JWT"))
                );
                authentication.setDetails(userId);
                SecurityContextHolder.getContext().setAuthentication(authentication);
            }
        }

        chain.doFilter(request, response);
    }
}