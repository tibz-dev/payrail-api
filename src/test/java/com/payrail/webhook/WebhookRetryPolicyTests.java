package com.payrail.webhook;

import org.junit.jupiter.api.Test;
import java.time.Duration;
import static org.junit.jupiter.api.Assertions.*;

class WebhookRetryPolicyTests {
    @Test
    void backoffDoubles() {
        assertEquals(Duration.ofMinutes(1), WebhookRetryPolicy.delayAfterFailure(1).orElseThrow());
        assertEquals(Duration.ofMinutes(2), WebhookRetryPolicy.delayAfterFailure(2).orElseThrow());
        assertEquals(Duration.ofMinutes(64), WebhookRetryPolicy.delayAfterFailure(7).orElseThrow());
    }

    @Test
    void eighthFailureExhaustsRetries() {
        assertTrue(WebhookRetryPolicy.delayAfterFailure(8).isEmpty());
    }

    @Test
    void onlySuccessfulHttpResponsesCountAsDelivered() {
        assertTrue(WebhookRetryPolicy.isSuccessful(204));
        assertFalse(WebhookRetryPolicy.isSuccessful(302));
        assertFalse(WebhookRetryPolicy.isSuccessful(429));
        assertFalse(WebhookRetryPolicy.isSuccessful(500));
    }
}
