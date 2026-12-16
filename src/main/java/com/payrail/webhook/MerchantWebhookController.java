package com.payrail.webhook;

import com.payrail.common.error.ApiException;
import com.payrail.common.error.ErrorCode;
import com.payrail.merchant.MerchantRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/merchant/webhooks")
public class MerchantWebhookController {
    private final JdbcTemplate jdbc;
    private final MerchantRepository merchants;

    public MerchantWebhookController(JdbcTemplate jdbc, MerchantRepository merchants) {
        this.jdbc = jdbc;
        this.merchants = merchants;
    }

    private UUID merchantId(Authentication auth) {
        return merchants.findByMerchantRef(auth.getName()).orElseThrow(this::notFound).getId();
    }

    private ApiException notFound() {
        return new ApiException(ErrorCode.NOT_FOUND, HttpStatus.NOT_FOUND, "Webhook resource not found.");
    }

    @GetMapping("/deliveries")
    public List<Map<String, Object>> deliveries(Authentication auth) {
        return jdbc.queryForList("""
            SELECT j.id, j.event_id, e.event_type, j.status, j.attempt_count,
                   j.replay_count, j.next_attempt_at, j.created_at
            FROM webhook_delivery_jobs j
            JOIN payment_event_outbox e ON e.id = j.event_id
            JOIN webhook_subscriptions s ON s.id = j.subscription_id
            WHERE e.merchant_id = ? AND s.merchant_id = e.merchant_id
            ORDER BY j.created_at DESC, j.id DESC LIMIT 100
            """, merchantId(auth));
    }

    @GetMapping("/deliveries/{id}/attempts")
    public List<Map<String, Object>> attempts(Authentication auth, @PathVariable UUID id) {
        UUID merchant = merchantId(auth);
        requireOwned(id, merchant);
        return jdbc.queryForList("""
            SELECT a.attempt_number, a.http_status, a.outcome, a.attempted_at
            FROM webhook_delivery_attempts a
            JOIN webhook_delivery_jobs j ON j.id = a.job_id
            JOIN payment_event_outbox e ON e.id = j.event_id
            JOIN webhook_subscriptions s ON s.id = j.subscription_id
            WHERE j.id = ? AND e.merchant_id = ? AND s.merchant_id = e.merchant_id
            ORDER BY a.attempt_number
            """, id, merchant);
    }

    private void requireOwned(UUID id, UUID merchant) {
        Boolean exists = jdbc.queryForObject("""
            SELECT EXISTS (SELECT 1 FROM webhook_delivery_jobs j
            JOIN payment_event_outbox e ON e.id = j.event_id
            JOIN webhook_subscriptions s ON s.id = j.subscription_id
            WHERE j.id = ? AND e.merchant_id = ? AND s.merchant_id = e.merchant_id)
            """, Boolean.class, id, merchant);
        if (!Boolean.TRUE.equals(exists)) throw notFound();
    }

    @PostMapping("/deliveries/{id}/replay")
    @ResponseStatus(HttpStatus.ACCEPTED)
    @Transactional
    public void replay(Authentication auth, @PathVariable UUID id) {
        UUID merchant = merchantId(auth);
        requireOwned(id, merchant);
        int updated = jdbc.update("""
            UPDATE webhook_delivery_jobs j
            SET status = 'PENDING', next_attempt_at = now(),
                attempt_limit = attempt_count + 8, replay_count = replay_count + 1
            FROM payment_event_outbox e, webhook_subscriptions s
            WHERE j.id = ? AND j.event_id = e.id AND j.subscription_id = s.id
            AND e.merchant_id = ? AND s.merchant_id = e.merchant_id AND s.active = TRUE
            AND j.status = 'DEAD_LETTER' AND j.replay_count < 3
            """, id, merchant);
        if (updated != 1) throw new ApiException(ErrorCode.INVALID_STATE_TRANSITION,
            HttpStatus.CONFLICT, "Delivery is not eligible for replay.");
    }
}
