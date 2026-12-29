package com.payrail.auth;

import com.payrail.auth.dto.LoginRequest;
import com.payrail.auth.dto.RegisterRequest;
import com.payrail.common.error.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.beans.factory.annotation.Value;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = {
    "payrail.recovery.outbox-key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
    "payrail.email.enabled=false"
})
class RegistrationVerificationIntegrationTest {
    @Autowired AuthService auth;
    @Autowired EmailVerificationController verification;
    @Autowired JdbcTemplate jdbc;
    @Value("${payrail.recovery.outbox-key}") String key;

    @Test
    void registrationRequiresVerificationThenAcceptsOriginalPassword() throws Exception {
        String email=UUID.randomUUID()+"@example.invalid";
        String password="Original-test-password";
        auth.register(new RegisterRequest("Test workspace","Test contact",email,password));
        var login=new LoginRequest(email,password);
        assertThrows(ApiException.class,()->auth.login(login));
        var row=jdbc.queryForMap("""
            SELECT t.id,o.encrypted_payload FROM user_credential_tokens t
            JOIN users u ON u.id=t.user_id
            JOIN credential_email_outbox o ON o.token_id=t.id
            WHERE u.email=? AND t.purpose='EMAIL_VERIFICATION'
            """,email);
        byte[] payload=(byte[])row.get("encrypted_payload");
        Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE,new SecretKeySpec(Base64.getDecoder().decode(key),"AES"),
            new GCMParameterSpec(128,Arrays.copyOfRange(payload,0,12)));
        cipher.updateAAD(row.get("id").toString().getBytes(StandardCharsets.UTF_8));
        String token=new String(cipher.doFinal(Arrays.copyOfRange(payload,12,payload.length)),StandardCharsets.UTF_8);
        verification.verify(new EmailVerificationController.VerificationRequest(token));
        assertNotNull(auth.login(login).token());
        assertThrows(ApiException.class,()->auth.login(new LoginRequest(email,"Incorrect-test-password")));
        assertThrows(ApiException.class,()->verification.verify(new EmailVerificationController.VerificationRequest(token)));
    }
}
