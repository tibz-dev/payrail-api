CREATE TABLE user_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id UUID NOT NULL,
    user_id UUID NOT NULL,
    event_type VARCHAR(80) NOT NULL,
    title VARCHAR(160) NOT NULL,
    message VARCHAR(1000) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    read_at TIMESTAMPTZ,
    FOREIGN KEY (merchant_id,user_id) REFERENCES merchant_memberships(merchant_id,user_id)
);
CREATE INDEX idx_notifications_inbox
    ON user_notifications(merchant_id,user_id,created_at DESC,id);
CREATE INDEX idx_notifications_unread
    ON user_notifications(merchant_id,user_id,created_at DESC)
    WHERE read_at IS NULL;
