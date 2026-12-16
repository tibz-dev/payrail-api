package com.payrail.config;

import com.payrail.apikey.ApiKeyService;
import com.payrail.common.error.ApiException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.util.List;

public class ApiKeyAuthFilter extends OncePerRequestFilter {
    private final ApiKeyService apiKeyService;

    public ApiKeyAuthFilter(ApiKeyService apiKeyService) {
        this.apiKeyService = apiKeyService;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();
        return !(path.equals("/api/v1/payments") || path.startsWith("/api/v1/payments/"));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        String key = request.getHeader("X-API-Key");
        if (key != null) {
            if (request.getHeader("Authorization") != null) {
                response.sendError(400, "Use only one authentication method");
                return;
            }
            try {
                String merchantRef = apiKeyService.resolveMerchantRef(key);
                SecurityContextHolder.getContext().setAuthentication(
                    new UsernamePasswordAuthenticationToken(merchantRef, null,
                        List.of(new SimpleGrantedAuthority("API_KEY"))));
            } catch (ApiException ex) {
                SecurityContextHolder.clearContext();
                response.sendError(401, "Invalid API key");
                return;
            }
        }
        chain.doFilter(request, response);
    }
}
