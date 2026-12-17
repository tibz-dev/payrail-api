CREATE INDEX idx_payment_events_payment_created_id ON payment_events (payment_id, created_at DESC, id DESC);
