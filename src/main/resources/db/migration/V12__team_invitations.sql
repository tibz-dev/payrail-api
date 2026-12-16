CREATE TABLE merchant_invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id UUID NOT NULL REFERENCES merchants(id),
    invited_by UUID NOT NULL,
    email VARCHAR(255) NOT NULL,
    role_id UUID NOT NULL,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL,
    accepted_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    FOREIGN KEY (merchant_id, invited_by) REFERENCES merchant_memberships(merchant_id,user_id),
    FOREIGN KEY (merchant_id, role_id) REFERENCES merchant_roles(merchant_id,id),
    CHECK (expires_at > created_at),
    CHECK (accepted_at IS NULL OR revoked_at IS NULL)
);
CREATE INDEX idx_invitations_merchant ON merchant_invitations(merchant_id,created_at DESC);
