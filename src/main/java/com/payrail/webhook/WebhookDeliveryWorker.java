package com.payrail.webhook;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

@Component
@ConditionalOnProperty(name = "payrail.webhook.delivery-enabled", havingValue = "true")
public class WebhookDeliveryWorker {
    private final WebhookDeliveryStore store;
    private final JdbcTemplate jdbc;
    private final WebhookHttpTransport transport;
    private final WebhookSigningKeyProvider keys;

    public WebhookDeliveryWorker(WebhookDeliveryStore store, JdbcTemplate jdbc,
                                 WebhookHttpTransport transport, WebhookSigningKeyProvider keys) {
        this.store = store;
        this.jdbc = jdbc;
        this.transport = transport;
        this.keys = keys;
    }

    private record Delivery(String eventId, String destination, String keyRef, String payload) {}

    @Scheduled(fixedDelayString = "${payrail.webhook.poll-ms:5000}")
    public void poll() {
        store.recoverExhaustedLeases();
        var claimed = store.claim();
        if (claimed.isEmpty()) return;
        var claim = claimed.get();
        Integer status = null;
        byte[] key = null;
        try {
            var delivery = jdbc.queryForObject("""
                SELECT e.id, s.destination_url, s.signing_key_ref, e.payload
                FROM webhook_delivery_jobs j
                JOIN payment_event_outbox e ON e.id = j.event_id
                JOIN webhook_subscriptions s ON s.id = j.subscription_id
                WHERE j.id = ? AND j.lease_token = ? AND s.active = TRUE
                AND s.merchant_id = e.merchant_id
                """, (rs, n) -> new Delivery(rs.getString("id"), rs.getString("destination_url"),
                    rs.getString("signing_key_ref"), rs.getString("payload")), claim.id(), claim.token());
            key = keys.resolve(delivery.keyRef());
            status = transport.deliver(delivery.destination(), delivery.eventId(),
                delivery.payload().getBytes(StandardCharsets.UTF_8), key);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        } catch (java.io.IOException | RuntimeException ex) {
            // Record a failed attempt without persisting secrets or remote response bodies.
        } finally {
            if (key != null) Arrays.fill(key, (byte) 0);
        }
        store.complete(claim, status);
    }
}
