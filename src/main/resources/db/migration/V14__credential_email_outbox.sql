CREATE TABLE credential_email_outbox (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    token_id UUID NOT NULL UNIQUE REFERENCES user_credential_tokens(id),
    encrypted_payload BYTEA NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
    delivered_at TIMESTAMPTZ,
    discarded_at TIMESTAMPTZ,
    CHECK (delivered_at IS NULL OR discarded_at IS NULL)
);
CREATE INDEX idx_credential_email_due ON credential_email_outbox(next_attempt_at)
    WHERE delivered_at IS NULL AND discarded_at IS NULL;

CREATE TABLE credential_recovery_throttle (
    subject_hash VARCHAR(64) PRIMARY KEY,
    window_started_at TIMESTAMPTZ NOT NULL,
    request_count INTEGER NOT NULL CHECK (request_count > 0)
);
