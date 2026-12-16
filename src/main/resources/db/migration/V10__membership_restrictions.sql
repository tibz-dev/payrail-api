ALTER TABLE merchant_memberships
    ADD COLUMN removed_at TIMESTAMPTZ;

CREATE TABLE membership_restrictions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id UUID NOT NULL,
    user_id UUID NOT NULL,
    actor_user_id UUID NOT NULL,
    kind VARCHAR(20) NOT NULL CHECK (kind IN ('BLOCK','BAN')),
    reason VARCHAR(500) NOT NULL CHECK (length(trim(reason)) > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    revoked_by UUID,
    FOREIGN KEY (merchant_id, user_id) REFERENCES merchant_memberships(merchant_id,user_id),
    FOREIGN KEY (merchant_id, actor_user_id) REFERENCES merchant_memberships(merchant_id,user_id),
    FOREIGN KEY (merchant_id, revoked_by) REFERENCES merchant_memberships(merchant_id,user_id),
    CHECK (expires_at IS NULL OR expires_at > created_at),
    CHECK (kind <> 'BAN' OR expires_at IS NULL),
    CHECK ((revoked_at IS NULL) = (revoked_by IS NULL))
);
CREATE INDEX idx_membership_restrictions_active
    ON membership_restrictions(merchant_id,user_id,expires_at)
    WHERE revoked_at IS NULL;
