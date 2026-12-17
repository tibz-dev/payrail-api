CREATE INDEX idx_payments_merchant_created_id ON payments (merchant_id, created_at DESC, id DESC);
CREATE INDEX idx_payments_merchant_status_created_id ON payments (merchant_id, status, created_at DESC, id DESC);
