CREATE TABLE webhook_subscriptions (
    id UUID PRIMARY KEY,
    merchant_id UUID NOT NULL REFERENCES merchants(id),
    destination_url VARCHAR(500) NOT NULL,
    signing_key_ref VARCHAR(255) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_webhook_subscriptions_merchant ON webhook_subscriptions(merchant_id);

CREATE TABLE webhook_delivery_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES payment_event_outbox(id),
    subscription_id UUID NOT NULL REFERENCES webhook_subscriptions(id),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING','IN_FLIGHT','DELIVERED','DEAD_LETTER')),
    attempt_count INT NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
    next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    lease_until TIMESTAMPTZ,
    lease_token UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (event_id, subscription_id)
);
CREATE INDEX idx_webhook_jobs_due ON webhook_delivery_jobs(next_attempt_at)
    WHERE status = 'PENDING';

CREATE TABLE webhook_delivery_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID NOT NULL REFERENCES webhook_delivery_jobs(id),
    attempt_number INT NOT NULL CHECK (attempt_number > 0),
    http_status INT,
    outcome VARCHAR(40) NOT NULL,
    attempted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (job_id, attempt_number)
);
