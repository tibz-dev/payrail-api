package com.payrail.auth;

import com.payrail.common.error.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;
import java.util.HexFormat;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class CredentialRecoveryIntegrationTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder encoder;
    @Autowired CredentialRecoveryController recovery;
    @Autowired EmailVerificationController verification;

    private UUID user() {
        return jdbc.queryForObject("""
            INSERT INTO users(email,password_hash,password_change_required,created_at,updated_at)
            VALUES (?,?,true,now(),now()) RETURNING id
            """,UUID.class,UUID.randomUUID()+"@example.invalid",encoder.encode("Initial-test-password"));
    }

    private String token(UUID user,String purpose,boolean expired) throws Exception {
        byte[] random=new byte[32];
        new java.security.SecureRandom().nextBytes(random);
        String token=java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(random);
        String hash=HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
        jdbc.update("""
            INSERT INTO user_credential_tokens(user_id,purpose,token_hash,credential_version,created_at,expires_at)
            VALUES (?,?,?,0,now()-interval '2 hours',now()+(? * interval '1 minute'))
            """,user,purpose,hash,expired?-1:15);
        return token;
    }

    @Test
    void activationConsumesTokenAndUpdatesCredentialVersion() throws Exception {
        UUID user=user();
        String token=token(user,"ACTIVATION",false);
        recovery.activate(new CredentialRecoveryController.RecoveryRequest(token,"New-test-password"));
        assertEquals(1L,jdbc.queryForObject("SELECT credential_version FROM users WHERE id=?",Long.class,user));
        assertEquals(Boolean.FALSE,jdbc.queryForObject("SELECT password_change_required FROM users WHERE id=?",Boolean.class,user));
        assertTrue(encoder.matches("New-test-password",jdbc.queryForObject("SELECT password_hash FROM users WHERE id=?",String.class,user)));
        assertEquals(1,jdbc.queryForObject("SELECT count(*)::integer FROM user_credential_tokens WHERE user_id=? AND consumed_at IS NOT NULL",Integer.class,user));
        assertThrows(ApiException.class,()->recovery.activate(new CredentialRecoveryController.RecoveryRequest(token,"Another-test-password")));
    }

    @Test
    void verificationPreservesPasswordAndRejectsReplay() throws Exception {
        UUID user=user();
        jdbc.update("UPDATE users SET password_change_required=false,email_verification_required=true WHERE id=?",user);
        String original=jdbc.queryForObject("SELECT password_hash FROM users WHERE id=?",String.class,user);
        String link=token(user,"EMAIL_VERIFICATION",false);
        verification.verify(new EmailVerificationController.VerificationRequest(link));
        assertEquals(Boolean.FALSE,jdbc.queryForObject("SELECT email_verification_required FROM users WHERE id=?",Boolean.class,user));
        assertEquals(original,jdbc.queryForObject("SELECT password_hash FROM users WHERE id=?",String.class,user));
        assertThrows(ApiException.class,()->verification.verify(new EmailVerificationController.VerificationRequest(link)));
    }

    @Test
    void verificationRejectsInvitationAndExpiredTokens() throws Exception {
        UUID user=user();
        String invitation=token(user,"ACTIVATION",false);
        assertThrows(ApiException.class,()->verification.verify(new EmailVerificationController.VerificationRequest(invitation)));
        jdbc.update("UPDATE users SET password_change_required=false,email_verification_required=true WHERE id=?",user);
        String expired=token(user,"EMAIL_VERIFICATION",true);
        assertThrows(ApiException.class,()->verification.verify(new EmailVerificationController.VerificationRequest(expired)));
        assertEquals(Boolean.TRUE,jdbc.queryForObject("SELECT email_verification_required FROM users WHERE id=?",Boolean.class,user));
    }

    @Test
    void expiredResetIsRejected() throws Exception {
        UUID user=user();
        String token=token(user,"PASSWORD_RESET",true);
        assertThrows(ApiException.class,()->recovery.reset(new CredentialRecoveryController.RecoveryRequest(token,"New-test-password")));
    }

    @Test
    void activationTokenCannotBeUsedAsResetToken() throws Exception {
        UUID user=user();
        String token=token(user,"ACTIVATION",false);
        assertThrows(ApiException.class,()->recovery.reset(new CredentialRecoveryController.RecoveryRequest(token,"New-test-password")));
    }

    @Test
    void resetRevokesOtherOutstandingTokens() throws Exception {
        UUID user=user();
        String first=token(user,"PASSWORD_RESET",false);
        token(user,"ACTIVATION",false);
        recovery.reset(new CredentialRecoveryController.RecoveryRequest(first,"New-test-password"));
        assertEquals(1,jdbc.queryForObject("SELECT count(*)::integer FROM user_credential_tokens WHERE user_id=? AND revoked_at IS NOT NULL",Integer.class,user));
        assertEquals(1L,jdbc.queryForObject("SELECT credential_version FROM users WHERE id=?",Long.class,user));
    }
}
