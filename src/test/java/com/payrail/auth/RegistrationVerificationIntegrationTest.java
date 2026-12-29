package com.payrail.auth;

import com.payrail.auth.dto.LoginRequest;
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
import org.springframework.web.context.WebApplicationContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
    "payrail.recovery.outbox-key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
    "payrail.email.enabled=false"
})
class RegistrationVerificationIntegrationTest {
    @Autowired AuthService auth;
    @Autowired WebApplicationContext context;
    @Autowired ForgotPasswordController recovery;
    @Autowired JdbcTemplate jdbc;
    @Value("${payrail.recovery.outbox-key}") String key;

    @Test
    void registrationRequiresVerificationThenAcceptsOriginalPassword() throws Exception {
        String email=UUID.randomUUID()+"@example.invalid";
        String password="Original-test-password";
        MockMvc mvc=MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        String registration=String.format("{\"businessName\":\"Test workspace\",\"contactName\":\"Test contact\",\"email\":\"%s\",\"password\":\"%s\"}",email,password);
        String login=String.format("{\"email\":\"%s\",\"password\":\"%s\"}",email,password);
        mvc.perform(post("/api/v1/auth/register").contentType("application/json").content(registration))
            .andExpect(status().isCreated());
        mvc.perform(post("/api/v1/auth/login").contentType("application/json").content(login))
            .andExpect(status().isUnauthorized());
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
        String verificationRequest=String.format("{\"token\":\"%s\"}",token);
        mvc.perform(post("/api/v1/auth/verify-email").contentType("application/json").content(verificationRequest))
            .andExpect(status().isNoContent());
        mvc.perform(post("/api/v1/auth/login").contentType("application/json").content(login))
            .andExpect(status().isOk()).andExpect(jsonPath("$.token").isNotEmpty());
        assertThrows(ApiException.class,()->auth.login(new LoginRequest(email,"Incorrect-test-password")));
        mvc.perform(post("/api/v1/auth/verify-email").contentType("application/json").content(verificationRequest))
            .andExpect(status().isBadRequest());
    }
    @Test
    void resendKeepsLegacyActivationAndNewVerificationSeparate() {
        String legacyEmail=UUID.randomUUID()+"@example.invalid";
        String pendingEmail=UUID.randomUUID()+"@example.invalid";
        UUID legacy=jdbc.queryForObject("""
            INSERT INTO users(email,password_hash,password_change_required,created_at,updated_at)
            VALUES (?, 'fixture-hash', true, now(), now()) RETURNING id
            """,UUID.class,legacyEmail);
        UUID pending=jdbc.queryForObject("""
            INSERT INTO users(email,password_hash,email_verification_required,created_at,updated_at)
            VALUES (?, 'fixture-hash', true, now(), now()) RETURNING id
            """,UUID.class,pendingEmail);
        recovery.resendActivation(new ForgotPasswordController.Request(legacyEmail));
        recovery.resendActivation(new ForgotPasswordController.Request(pendingEmail));
        assertEquals("ACTIVATION",jdbc.queryForObject("SELECT purpose FROM user_credential_tokens WHERE user_id=?",String.class,legacy));
        assertEquals("EMAIL_VERIFICATION",jdbc.queryForObject("SELECT purpose FROM user_credential_tokens WHERE user_id=?",String.class,pending));
        assertEquals(Boolean.TRUE,jdbc.queryForObject("SELECT password_change_required FROM users WHERE id=?",Boolean.class,legacy));
        assertEquals(Boolean.TRUE,jdbc.queryForObject("SELECT email_verification_required FROM users WHERE id=?",Boolean.class,pending));
    }
}
