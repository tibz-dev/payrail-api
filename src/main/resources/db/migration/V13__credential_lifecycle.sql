ALTER TABLE users
    ADD COLUMN password_change_required BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN credential_version BIGINT NOT NULL DEFAULT 0,
    ADD COLUMN password_changed_at TIMESTAMPTZ;

CREATE TABLE user_credential_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    purpose VARCHAR(30) NOT NULL CHECK (purpose IN ('ACTIVATION','PASSWORD_RESET')),
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    credential_version BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    CHECK (expires_at > created_at),
    CHECK (consumed_at IS NULL OR revoked_at IS NULL)
);
CREATE INDEX idx_credential_tokens_user ON user_credential_tokens(user_id,purpose);
