package com.payrail.webhook;

import com.payrail.payment.Payment;
import com.payrail.payment.PaymentStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;
import tools.jackson.databind.ObjectMapper;
import java.util.Map;
import java.util.UUID;
import java.time.Instant;

@Service
public class PaymentEventOutbox {
    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;

    public PaymentEventOutbox(JdbcTemplate jdbc, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.mapper = mapper;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void append(Payment payment, PaymentStatus target) {
        UUID id = UUID.randomUUID();
        String type = "payment." + target.name().toLowerCase(java.util.Locale.ROOT);
        String payload = mapper.writeValueAsString(Map.of(
            "id", id.toString(),
            "type", type,
            "created_at", Instant.now().toString(),
            "data", Map.of("payment_id", payment.getPaymentRef(),
                "status", target.name(), "amount", payment.getAmountMinor(),
                "currency", payment.getCurrency())));
        jdbc.update("INSERT INTO payment_event_outbox (id, payment_id, merchant_id, event_type, payload) VALUES (?, ?, ?, ?, ?)",
            id, payment.getId(), payment.getMerchant().getId(), type, payload);
        jdbc.update("""
            INSERT INTO webhook_delivery_jobs (event_id, subscription_id)
            SELECT ?, id FROM webhook_subscriptions
            WHERE merchant_id = ? AND active = TRUE
            ON CONFLICT (event_id, subscription_id) DO NOTHING
            """, id, payment.getMerchant().getId());
    }
}
