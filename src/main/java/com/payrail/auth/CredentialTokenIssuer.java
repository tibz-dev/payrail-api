package com.payrail.auth;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.security.MessageDigest;
import java.util.*;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

@Service
public class CredentialTokenIssuer {
    private final JdbcTemplate jdbc;
    private final String encodedKey;
    private final SecureRandom random = new SecureRandom();
    public CredentialTokenIssuer(JdbcTemplate jdbc, @Value("${payrail.recovery.outbox-key:}") String encodedKey) {
        this.jdbc=jdbc; this.encodedKey=encodedKey;
    }
    @Transactional(propagation=Propagation.MANDATORY)
    public void issue(UUID user, long version, boolean activation) {
        issueForPurpose(user, version, activation?"ACTIVATION":"PASSWORD_RESET");
    }

    @Transactional(propagation=Propagation.MANDATORY)
    public void issueEmailVerification(UUID user, long version) {
        issueForPurpose(user, version, "EMAIL_VERIFICATION");
    }

    private void issueForPurpose(UUID user, long version, String purpose) {
        int minutes="PASSWORD_RESET".equals(purpose)?15:1440;
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        UUID tokenId = jdbc.queryForObject("""
            INSERT INTO user_credential_tokens(user_id,purpose,token_hash,credential_version,expires_at)
            VALUES (?,?,?,?,now() + (? * interval '1 minute')) RETURNING id
            """, UUID.class,user,purpose,hash(token),version,minutes);
        jdbc.update("INSERT INTO credential_email_outbox(token_id,encrypted_payload) VALUES (?,?)",
            tokenId,encrypt(token,tokenId));
    }

    private byte[] encrypt(String token, UUID tokenId) {
        byte[] key = Base64.getDecoder().decode(encodedKey);
        try {
            if (key.length != 32) throw new IllegalStateException("Invalid recovery encryption configuration");
            byte[] nonce = new byte[12];
            random.nextBytes(nonce);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE,new SecretKeySpec(key,"AES"),new GCMParameterSpec(128,nonce));
            cipher.updateAAD(tokenId.toString().getBytes(StandardCharsets.UTF_8));
            byte[] encrypted = cipher.doFinal(token.getBytes(StandardCharsets.UTF_8));
            return java.nio.ByteBuffer.allocate(nonce.length+encrypted.length).put(nonce).put(encrypted).array();
        } catch (java.security.GeneralSecurityException e) {
            throw new IllegalStateException("Recovery encryption failed",e);
        } finally {
            Arrays.fill(key,(byte)0);
        }
    }

    private String hash(String value) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8))); }
        catch (java.security.NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }
}
