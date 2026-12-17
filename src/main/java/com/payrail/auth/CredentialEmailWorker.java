package com.payrail.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.ObjectMapper;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;

@Component
@ConditionalOnProperty(name="payrail.email.enabled", havingValue="true")
public class CredentialEmailWorker {
    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final ObjectMapper json;
    private final String apiKey, from, origin;
    private final byte[] key;
    private final HttpClient http = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(5)).followRedirects(HttpClient.Redirect.NEVER).build();

    public CredentialEmailWorker(JdbcTemplate jdbc, TransactionTemplate tx, ObjectMapper json,
        @Value("${RESEND_API_KEY:}") String apiKey,
        @Value("${PAYRAIL_EMAIL_FROM:}") String from,
        @Value("${PAYRAIL_FRONTEND_URL:}") String origin,
        @Value("${payrail.recovery.outbox-key:}") String encodedKey) {
        this.jdbc=jdbc; this.tx=tx; this.json=json; this.apiKey=apiKey; this.from=from;
        URI uri=URI.create(origin);
        if (!"https".equals(uri.getScheme()) || uri.getHost()==null || uri.getUserInfo()!=null
            || uri.getQuery()!=null || uri.getFragment()!=null || !(uri.getPath().isEmpty() || uri.getPath().equals("/"))
            || apiKey.isBlank() || from.isBlank()) throw new IllegalStateException("Invalid email configuration");
        this.origin=origin.endsWith("/")?origin.substring(0,origin.length()-1):origin;
        this.key=Base64.getDecoder().decode(encodedKey);
        if(key.length!=32) throw new IllegalStateException("Invalid outbox key");
    }

    @Scheduled(fixedDelay=5000)
    public void deliver() {
        tx.executeWithoutResult(status -> {
            jdbc.update("""
                UPDATE credential_email_outbox o SET discarded_at=now(), encrypted_payload=decode('','hex')
                FROM user_credential_tokens t, users u
                WHERE o.token_id=t.id AND u.id=t.user_id AND o.delivered_at IS NULL AND o.discarded_at IS NULL
                AND (t.expires_at<=now() OR t.revoked_at IS NOT NULL OR t.consumed_at IS NOT NULL
                    OR t.credential_version<>u.credential_version OR o.attempt_count>=5)
                """);
            var rows=jdbc.queryForList("""
                SELECT o.id,o.token_id,o.encrypted_payload,u.email,t.purpose
                FROM credential_email_outbox o JOIN user_credential_tokens t ON t.id=o.token_id
                JOIN users u ON u.id=t.user_id
                WHERE o.delivered_at IS NULL AND o.discarded_at IS NULL AND o.next_attempt_at<=now()
                AND t.expires_at>clock_timestamp() AND t.revoked_at IS NULL AND t.consumed_at IS NULL
                AND t.credential_version=u.credential_version
                ORDER BY o.next_attempt_at LIMIT 1 FOR UPDATE OF o SKIP LOCKED
                """);
            if(rows.isEmpty()) return;
            var row=rows.get(0);
            UUID id=(UUID)row.get("id");
            boolean sent=false;
            try {
                byte[] payload=(byte[])row.get("encrypted_payload");
                Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
                cipher.init(Cipher.DECRYPT_MODE,new SecretKeySpec(key,"AES"),new GCMParameterSpec(128,Arrays.copyOfRange(payload,0,12)));
                cipher.updateAAD(row.get("token_id").toString().getBytes(StandardCharsets.UTF_8));
                String token=new String(cipher.doFinal(Arrays.copyOfRange(payload,12,payload.length)),StandardCharsets.UTF_8);
                if(!token.matches("[A-Za-z0-9_-]{43}")) throw new IllegalStateException("Invalid payload");
                String purpose=(String)row.get("purpose");
                String route=switch(purpose) {
                    case "EMAIL_VERIFICATION" -> "/verify-email";
                    case "ACTIVATION" -> "/activate";
                    case "PASSWORD_RESET" -> "/reset-password";
                    default -> throw new IllegalStateException("Unknown credential purpose");
                };
                String link=origin+route+"#token="+token;
                String subject=switch(purpose) {
                    case "EMAIL_VERIFICATION" -> "Verify your PayRail email";
                    case "ACTIVATION" -> "Activate your PayRail account";
                    default -> "Reset your PayRail password";
                };
                String body=subject+"\n\nOpen this single-use link: "+link+"\n\nIf you did not request this, ignore this email.";
                String request=json.writeValueAsString(Map.of("from",from,"to",List.of(row.get("email")),"subject",subject,"text",body));
                var response=http.send(HttpRequest.newBuilder(URI.create("https://api.resend.com/emails"))
                    .timeout(Duration.ofSeconds(10)).header("Authorization","Bearer "+apiKey)
                    .header("Content-Type","application/json").header("Idempotency-Key",id.toString())
                    .POST(HttpRequest.BodyPublishers.ofString(request)).build(),HttpResponse.BodyHandlers.discarding());
                sent=response.statusCode()>=200 && response.statusCode()<300;
            } catch(InterruptedException e) {
                Thread.currentThread().interrupt();
            } catch(Exception e) {
                // Never log credential payloads or provider request bodies.
            }
            if(sent) jdbc.update("UPDATE credential_email_outbox SET delivered_at=now(), encrypted_payload=decode('','hex'), attempt_count=attempt_count+1 WHERE id=?",id);
            else jdbc.update("UPDATE credential_email_outbox SET attempt_count=attempt_count+1,next_attempt_at=now()+interval '1 minute' WHERE id=?",id);
        });
    }
}
