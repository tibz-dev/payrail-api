CREATE TABLE merchant_memberships (
    merchant_id UUID NOT NULL REFERENCES merchants(id),
    user_id UUID NOT NULL REFERENCES users(id),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'DISABLED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (merchant_id, user_id)
);
CREATE INDEX idx_memberships_user ON merchant_memberships(user_id);

INSERT INTO merchant_memberships (merchant_id, user_id)
SELECT id, user_id FROM merchants;
