package com.payrail.auth;

import com.payrail.auth.dto.*;
import com.payrail.common.error.ApiException;
import com.payrail.common.error.ErrorCode;
import com.payrail.common.id.PublicIdGenerator;
import com.payrail.merchant.Merchant;
import com.payrail.merchant.MerchantRepository;
import com.payrail.user.User;
import com.payrail.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final MerchantRepository merchantRepository;
    private final PasswordEncoder passwordEncoder;
    private final PublicIdGenerator idGenerator;
    private final JwtTokenProvider jwtTokenProvider;
    private final MerchantIdentityInitializer identityInitializer;
    private final JdbcTemplate jdbc;

    public AuthService(UserRepository userRepository, MerchantRepository merchantRepository,
                       PasswordEncoder passwordEncoder, PublicIdGenerator idGenerator,
                       JwtTokenProvider jwtTokenProvider, MerchantIdentityInitializer identityInitializer, JdbcTemplate jdbc) {
        this.userRepository = userRepository;
        this.merchantRepository = merchantRepository;
        this.passwordEncoder = passwordEncoder;
        this.idGenerator = idGenerator;
        this.jwtTokenProvider = jwtTokenProvider;
        this.identityInitializer = identityInitializer;
        this.jdbc = jdbc;
    }

    @Transactional
    public RegisterResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new ApiException(ErrorCode.EMAIL_ALREADY_EXISTS, HttpStatus.CONFLICT,
                    "An account with this email already exists.");
        }

        User user = new User(request.email(), passwordEncoder.encode(request.password()));
        userRepository.save(user);

        String merchantRef = idGenerator.generate("mch_");
        Merchant merchant = new Merchant(merchantRef, user, request.businessName(), request.contactName());
        merchantRepository.saveAndFlush(merchant);
        identityInitializer.initialize(merchant.getId(), user.getId());

        return new RegisterResponse(merchantRef, user.getEmail(), merchant.getCreatedAt());
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.email())
                .orElseThrow(() -> new ApiException(ErrorCode.INVALID_CREDENTIALS, HttpStatus.UNAUTHORIZED,
                        "Invalid email or password."));

        var credentials = jdbc.queryForList("SELECT password_hash, credential_version, password_change_required FROM users WHERE id = ? FOR UPDATE", user.getId());
        if (credentials.size() != 1 || Boolean.TRUE.equals(credentials.get(0).get("password_change_required")) ||
            !passwordEncoder.matches(request.password(), (String) credentials.get(0).get("password_hash"))) {
            throw new ApiException(ErrorCode.INVALID_CREDENTIALS, HttpStatus.UNAUTHORIZED,
                    "Invalid email or password.");
        }

        var workspaces = jdbc.queryForList("""
            SELECT m.merchant_ref FROM merchant_memberships mm
            JOIN merchants m ON m.id = mm.merchant_id
            WHERE mm.user_id = ? AND mm.status = 'ACTIVE' AND mm.removed_at IS NULL
              AND NOT EXISTS (
                SELECT 1 FROM membership_restrictions r
                WHERE r.merchant_id = mm.merchant_id AND r.user_id = mm.user_id
                  AND r.revoked_at IS NULL AND (r.expires_at IS NULL OR r.expires_at > now())
              )
            ORDER BY m.merchant_ref
            """, String.class, user.getId());
        if (request.merchantRef() != null) {
            workspaces = workspaces.stream().filter(request.merchantRef()::equals).toList();
        }
        if (workspaces.size() != 1) {
            throw new ApiException(ErrorCode.INVALID_CREDENTIALS, HttpStatus.UNAUTHORIZED,
                "No eligible workspace or workspace selection required.");
        }
        String token = jwtTokenProvider.generateToken(workspaces.get(0), user.getId(), ((Number) credentials.get(0).get("credential_version")).longValue());
        return new AuthResponse(token, jwtTokenProvider.getExpiry(token));
    }
}