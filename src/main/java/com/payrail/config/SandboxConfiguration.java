package com.payrail.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;
import java.util.Base64;
import java.nio.charset.StandardCharsets;

@Configuration
@Profile("sandbox")
public class SandboxConfiguration {
    public SandboxConfiguration(Environment env) {
        validate(env);
    }
    static void validate(Environment env) {
        String jwt=required(env,"JWT_SECRET");
        if(jwt.getBytes(StandardCharsets.UTF_8).length<32 || jwt.equals("change-me-local-dev-only-secret-value"))
            throw new IllegalStateException("Sandbox requires a strong non-default JWT_SECRET");
        String url=required(env,"DATABASE_URL");
        if(!url.startsWith("jdbc:postgresql:") || !url.contains("sslmode=verify-full"))
            throw new IllegalStateException("Sandbox database requires PostgreSQL TLS verify-full");
        required(env,"DB_USERNAME");
        if(required(env,"DB_PASSWORD").equals("payrail"))
            throw new IllegalStateException("Sandbox database password must not use the development default");
        try {
            if(Base64.getDecoder().decode(required(env,"PAYRAIL_RECOVERY_OUTBOX_KEY")).length!=32)
                throw new IllegalArgumentException();
        } catch(IllegalArgumentException e) {
            throw new IllegalStateException("Sandbox recovery key must be base64-encoded 32 bytes");
        }
    }
    private static String required(Environment env,String name) {
        String value=env.getProperty(name);
        if(value==null || value.isBlank()) throw new IllegalStateException("Missing sandbox setting: "+name);
        return value;
    }
}
