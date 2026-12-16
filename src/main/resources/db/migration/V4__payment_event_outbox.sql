CREATE TABLE payment_event_outbox (
    id UUID PRIMARY KEY,
    payment_id UUID NOT NULL REFERENCES payments(id),
    merchant_id UUID NOT NULL REFERENCES merchants(id),
    event_type VARCHAR(40) NOT NULL,
    payload TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (payment_id, event_type)
);
CREATE INDEX idx_event_outbox_merchant ON payment_event_outbox(merchant_id, created_at);
