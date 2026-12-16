package com.payrail.webhook;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;
import java.util.Optional;

@Service
public class WebhookDeliveryStore {
    private final JdbcTemplate jdbc;

    public WebhookDeliveryStore(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record Claim(UUID id, UUID token, int attempt, int attemptLimit) {}

    @Transactional
    public Optional<Claim> claim() {
        UUID token = UUID.randomUUID();
        var rows = jdbc.query("""
            WITH candidate AS (
                SELECT j.id FROM webhook_delivery_jobs j
                JOIN webhook_subscriptions s ON s.id = j.subscription_id
                WHERE s.active = TRUE AND j.attempt_count < j.attempt_limit AND
                    ((j.status = 'PENDING' AND j.next_attempt_at <= now())
                    OR (j.status = 'IN_FLIGHT' AND j.lease_until <= now()))
                ORDER BY j.next_attempt_at, j.id
                LIMIT 1 FOR UPDATE OF j SKIP LOCKED
            )
            UPDATE webhook_delivery_jobs j
            SET status = 'IN_FLIGHT', lease_token = ?, lease_until = now() + interval '2 minutes',
                attempt_count = attempt_count + 1
            FROM candidate WHERE j.id = candidate.id
            RETURNING j.id, j.attempt_count, j.attempt_limit
            """, (rs, n) -> new Claim(rs.getObject("id", UUID.class), token, rs.getInt("attempt_count"), rs.getInt("attempt_limit")), token);
        return rows.stream().findFirst();
    }

    @Transactional
    public boolean complete(Claim claim, Integer httpStatus) {
        boolean success = httpStatus != null && WebhookRetryPolicy.isSuccessful(httpStatus);
        var delay = WebhookRetryPolicy.delayAfterFailure(claim.attempt() - claim.attemptLimit() + WebhookRetryPolicy.MAX_ATTEMPTS);
        String status = success ? "DELIVERED" : delay.isPresent() ? "PENDING" : "DEAD_LETTER";
        long seconds = delay.map(java.time.Duration::toSeconds).orElse(0L);
        int updated = jdbc.update("""
            UPDATE webhook_delivery_jobs SET status = ?, lease_token = NULL, lease_until = NULL,
                next_attempt_at = now() + (? * interval '1 second')
            WHERE id = ? AND status = 'IN_FLIGHT' AND lease_token = ? AND attempt_count = ?
            """, status, seconds, claim.id(), claim.token(), claim.attempt());
        if (updated == 0) return false;
        jdbc.update("""
            INSERT INTO webhook_delivery_attempts (job_id, attempt_number, http_status, outcome)
            VALUES (?, ?, ?, ?)
            """, claim.id(), claim.attempt(), httpStatus, success ? "DELIVERED" : "FAILED");
        return true;
    }

    @Transactional
    public int recoverExhaustedLeases() {
        return jdbc.update("""
            UPDATE webhook_delivery_jobs SET status = 'DEAD_LETTER', lease_token = NULL, lease_until = NULL
            WHERE status = 'IN_FLIGHT' AND lease_until <= now() AND attempt_count >= attempt_limit
            """);
    }
}
