CREATE TABLE user_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id UUID NOT NULL,
    user_id UUID NOT NULL,
    identifier_hash VARCHAR(64) NOT NULL,
    display_name VARCHAR(160) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    blocked_at TIMESTAMPTZ,
    blocked_by UUID,
    block_reason VARCHAR(500),
    FOREIGN KEY (merchant_id,user_id) REFERENCES merchant_memberships(merchant_id,user_id),
    FOREIGN KEY (merchant_id,blocked_by) REFERENCES merchant_memberships(merchant_id,user_id),
    UNIQUE (merchant_id,user_id,identifier_hash),
    UNIQUE (merchant_id,user_id,id),
    CHECK (identifier_hash ~ '^[0-9a-f]{64}$'),
    CHECK ((blocked_at IS NULL AND blocked_by IS NULL AND block_reason IS NULL)
        OR (blocked_at IS NOT NULL AND blocked_by IS NOT NULL AND block_reason IS NOT NULL AND length(trim(block_reason)) > 0))
);

CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id UUID NOT NULL,
    user_id UUID NOT NULL,
    device_id UUID NOT NULL,
    credential_version BIGINT NOT NULL CHECK (credential_version >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    FOREIGN KEY (merchant_id,user_id,device_id) REFERENCES user_devices(merchant_id,user_id,id),
    CHECK (expires_at > created_at)
);

CREATE INDEX idx_devices_workspace ON user_devices(merchant_id,user_id,last_seen_at DESC);
CREATE INDEX idx_sessions_active ON user_sessions(merchant_id,user_id,expires_at) WHERE revoked_at IS NULL;
CREATE INDEX idx_sessions_device ON user_sessions(device_id) WHERE revoked_at IS NULL;
CREATE INDEX idx_sessions_expiry ON user_sessions(expires_at);
