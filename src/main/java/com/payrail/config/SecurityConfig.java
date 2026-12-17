package com.payrail.config;

import com.payrail.apikey.ApiKeyService;
import org.springframework.context.annotation.Bean;
import org.springframework.http.HttpMethod;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;

    public SecurityConfig(JwtAuthFilter jwtAuthFilter) {
        this.jwtAuthFilter = jwtAuthFilter;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http, ApiKeyService apiKeyService) throws Exception {
        return http
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.GET, "/health").permitAll()
                        .requestMatchers("/api/v1/auth/**").permitAll()
                        .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/merchant/users/*/request-password-reset").hasAuthority("team.manage")
                        .requestMatchers(HttpMethod.POST, "/api/v1/merchant/users/invite").hasAuthority("team.manage")
                        .requestMatchers(HttpMethod.GET, "/api/v1/merchant/roles", "/api/v1/merchant/roles/permissions", "/api/v1/merchant/roles/*").hasAuthority("roles.read")
                        .requestMatchers(HttpMethod.PATCH, "/api/v1/merchant/roles/*").hasAuthority("roles.manage")
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/merchant/roles/*").hasAuthority("roles.manage")
                        .requestMatchers(HttpMethod.POST, "/api/v1/merchant/roles", "/api/v1/merchant/roles/assign").hasAuthority("roles.manage")
                        .requestMatchers(HttpMethod.GET, "/api/v1/merchant/audit-logs", "/api/v1/merchant/audit-logs/*").hasAuthority("audit.read")
                        .requestMatchers(HttpMethod.GET, "/api/v1/merchant/users/*/restrictions").hasAuthority("audit.read")
                        .requestMatchers(HttpMethod.GET, "/api/v1/merchant/users", "/api/v1/merchant/users/*").hasAuthority("team.read")
                        .requestMatchers(HttpMethod.GET, "/api/v1/merchant/devices", "/api/v1/merchant/devices/*", "/api/v1/merchant/devices/*/sessions", "/api/v1/merchant/devices/*/sessions/*").hasAuthority("merchant.manage")
                        .requestMatchers(HttpMethod.POST, "/api/v1/merchant/devices/*/block", "/api/v1/merchant/devices/*/unblock", "/api/v1/merchant/devices/*/sessions/*/revoke").hasAuthority("merchant.manage")
                        .requestMatchers(HttpMethod.POST, "/api/v1/merchant/users/bulk-delete", "/api/v1/merchant/users/bulk-block", "/api/v1/merchant/users/*/block", "/api/v1/merchant/users/*/ban", "/api/v1/merchant/users/*/unblock").hasAuthority("team.manage")
                        .requestMatchers(HttpMethod.POST, "/api/v1/users/me/change-password").hasAuthority("JWT")
                        .requestMatchers(HttpMethod.GET, "/api/v1/users/me", "/api/v1/users/me/devices", "/api/v1/users/me/sessions", "/api/v1/users/me/devices/*", "/api/v1/users/me/sessions/*").hasAuthority("JWT")
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/users/me/sessions/*").hasAuthority("JWT")
                        .requestMatchers(HttpMethod.POST, "/api/v1/users/me/sessions/revoke-all").hasAuthority("JWT")
                        .requestMatchers(HttpMethod.GET, "/api/v1/notifications", "/api/v1/notifications/unread-count", "/api/v1/notifications/*").hasAuthority("JWT")
                        .requestMatchers(HttpMethod.PATCH, "/api/v1/notifications/*/read").hasAuthority("JWT")
                        .requestMatchers(HttpMethod.POST, "/api/v1/notifications/read-all").hasAuthority("JWT")
                        .requestMatchers(HttpMethod.GET, "/api/v1/merchant/api-keys").hasAuthority("api_keys.read")
                        .requestMatchers(HttpMethod.POST, "/api/v1/merchant/api-keys").hasAuthority("api_keys.manage")
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/merchant/api-keys/*").hasAuthority("api_keys.manage")
                        .requestMatchers(HttpMethod.GET, "/api/v1/merchant/webhooks/deliveries", "/api/v1/merchant/webhooks/deliveries/*/attempts").hasAuthority("webhooks.read")
                        .requestMatchers(HttpMethod.POST, "/api/v1/merchant/webhooks/deliveries/*/replay").hasAuthority("webhooks.manage")
                        .requestMatchers(HttpMethod.GET, "/api/v1/payments", "/api/v1/payments/*/events").hasAuthority("payments.read")
                        .requestMatchers(HttpMethod.GET, "/api/v1/payments/*").hasAnyAuthority("payments.read", "API_KEY")
                        .requestMatchers(HttpMethod.POST, "/api/v1/payments").hasAnyAuthority("payments.create", "API_KEY")
                        .requestMatchers("/api/v1/merchant/**", "/api/v1/payments", "/api/v1/payments/**").denyAll()
                        .requestMatchers("/internal/mock-provider/**").denyAll()
                        .requestMatchers("/api/v1/auth/**", "/api/v1/checkout/**").permitAll()
                        .anyRequest().denyAll())
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class)
                .addFilterAfter(new ApiKeyAuthFilter(apiKeyService), JwtAuthFilter.class)
                .build();
    }
}