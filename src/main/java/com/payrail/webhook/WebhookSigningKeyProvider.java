package com.payrail.webhook;

import org.springframework.stereotype.Component;
import java.util.Base64;

@Component
public class WebhookSigningKeyProvider {
    public byte[] resolve(String reference) {
        if (reference == null || !reference.matches("PAYRAIL_WEBHOOK_KEY_[A-Z0-9_]{1,80}")) {
            throw new IllegalArgumentException("Invalid signing key reference");
        }
        String value = System.getenv(reference);
        if (value == null) throw new IllegalStateException("Webhook signing key unavailable");
        byte[] key = Base64.getDecoder().decode(value);
        if (key.length < 32) throw new IllegalStateException("Webhook signing key is too short");
        return key;
    }
}
