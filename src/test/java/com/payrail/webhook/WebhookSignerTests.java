package com.payrail.webhook;

import org.junit.jupiter.api.Test;
import java.nio.charset.StandardCharsets;
import static org.junit.jupiter.api.Assertions.*;

class WebhookSignerTests {
    private final byte[] secret = "sandbox-test-secret".getBytes(StandardCharsets.UTF_8);
    private final byte[] body = "{\"status\":\"SUCCESS\"}".getBytes(StandardCharsets.UTF_8);

    @Test
    void validSignatureVerifies() {
        assertTrue(WebhookSigner.verify(secret, 123L, body, WebhookSigner.sign(secret, 123L, body)));
    }

    @Test
    void modifiedBodyFails() {
        String signature = WebhookSigner.sign(secret, 123L, body);
        assertFalse(WebhookSigner.verify(secret, 123L, new byte[]{1}, signature));
    }

    @Test
    void modifiedTimestampFails() {
        assertFalse(WebhookSigner.verify(secret, 124L, body, WebhookSigner.sign(secret, 123L, body)));
    }

    @Test
    void wrongSecretFails() {
        assertFalse(WebhookSigner.verify(new byte[]{1}, 123L, body, WebhookSigner.sign(secret, 123L, body)));
    }

    @Test
    void malformedSignatureFails() {
        assertFalse(WebhookSigner.verify(secret, 123L, body, "invalid"));
    }
}
