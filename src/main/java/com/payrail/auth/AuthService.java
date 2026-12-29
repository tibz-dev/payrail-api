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
    @org.springframework.beans.factory.annotation.Value("${payrail.identity.team-access-enabled:false}")
    private boolean teamAccessEnabled;
    private final CredentialTokenIssuer issuer;
    @org.springframework.beans.factory.annotation.Autowired
    private UserSessionService sessions;
    @org.springframework.beans.factory.annotation.Value("${payrail.identity.sessions-enabled:false}")
    private boolean sessionsEnabled;

    public AuthService(UserRepository userRepository, MerchantRepository merchantRepository,
                       PasswordEncoder passwordEncoder, PublicIdGenerator idGenerator,
                       JwtTokenProvider jwtTokenProvider, MerchantIdentityInitializer identityInitializer, JdbcTemplate jdbc, CredentialTokenIssuer issuer) {
        this.userRepository = userRepository;
        this.merchantRepository = merchantRepository;
        this.passwordEncoder = passwordEncoder;
        this.idGenerator = idGenerator;
        this.jwtTokenProvider = jwtTokenProvider;
        this.identityInitializer = identityInitializer;
        this.jdbc = jdbc;
        this.issuer = issuer;
    }

    @Transactional
    public RegisterResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase(java.util.Locale.ROOT);
        if (Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM users WHERE lower(email) = ?)",Boolean.class,email))) {
            throw new ApiException(ErrorCode.EMAIL_ALREADY_EXISTS, HttpStatus.CONFLICT,
                    "An account with this email already exists.");
        }

        if (request.password().length() < 12 || request.password().isBlank() || request.password().getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
            throw new ApiException(ErrorCode.WEAK_PASSWORD,HttpStatus.BAD_REQUEST,"Password must contain at least 12 characters and at most 72 UTF-8 bytes");
        }
        User user = new User(email, passwordEncoder.encode(request.password()));
        userRepository.save(user);

        String merchantRef = idGenerator.generate("mch_");
        Merchant merchant = new Merchant(merchantRef, user, request.businessName(), request.contactName());
        merchantRepository.saveAndFlush(merchant);
        identityInitializer.initialize(merchant.getId(), user.getId());
        jdbc.update("UPDATE users SET email_verification_required = true WHERE id = ?",user.getId());
        issuer.issueEmailVerification(user.getId(),0L);

        return new RegisterResponse(merchantRef, user.getEmail(), merchant.getCreatedAt());
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.email())
                .orElseThrow(() -> new ApiException(ErrorCode.INVALID_CREDENTIALS, HttpStatus.UNAUTHORIZED,
                        "Invalid email or password."));

        var credentials = jdbc.queryForList("SELECT password_hash, credential_version, password_change_required, email_verification_required FROM users WHERE id = ? FOR UPDATE", user.getId());
        if (credentials.size() != 1 || Boolean.TRUE.equals(credentials.get(0).get("password_change_required")) ||
            Boolean.TRUE.equals(credentials.get(0).get("email_verification_required")) ||
            !passwordEncoder.matches(request.password(), (String) credentials.get(0).get("password_hash"))) {
            throw new ApiException(ErrorCode.INVALID_CREDENTIALS, HttpStatus.UNAUTHORIZED,
                    "Invalid email or password.");
        }

        var workspaces = jdbc.queryForList("""
            SELECT m.merchant_ref FROM merchant_memberships mm
            JOIN merchants m ON m.id = mm.merchant_id
            WHERE mm.user_id = ? AND mm.status = 'ACTIVE' AND mm.removed_at IS NULL AND (m.user_id = mm.user_id OR ?)
              AND NOT EXISTS (
                SELECT 1 FROM membership_restrictions r
                WHERE r.merchant_id = mm.merchant_id AND r.user_id = mm.user_id
                  AND r.revoked_at IS NULL AND (r.expires_at IS NULL OR r.expires_at > now())
              )
            ORDER BY m.merchant_ref
            """, String.class, user.getId(), teamAccessEnabled);
        if (request.merchantRef() != null) {
            workspaces = workspaces.stream().filter(request.merchantRef()::equals).toList();
        }
        if (workspaces.size() != 1) {
            throw new ApiException(ErrorCode.INVALID_CREDENTIALS, HttpStatus.UNAUTHORIZED,
                "No eligible workspace or workspace selection required.");
        }
        long version=((Number) credentials.get(0).get("credential_version")).longValue();
        String token = sessionsEnabled
            ? sessions.issue(workspaces.get(0),user.getId(),version,request.deviceIdentifier(),request.deviceName())
            : jwtTokenProvider.generateToken(workspaces.get(0),user.getId(),version);
        return new AuthResponse(token, jwtTokenProvider.getExpiry(token));
    }
}