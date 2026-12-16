CREATE TABLE security_audit_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id UUID NOT NULL REFERENCES merchants(id),
    actor_user_id UUID NOT NULL,
    target_user_id UUID,
    event_type VARCHAR(80) NOT NULL,
    resource_type VARCHAR(40) NOT NULL,
    resource_id UUID,
    reason VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    FOREIGN KEY (merchant_id,actor_user_id) REFERENCES merchant_memberships(merchant_id,user_id),
    FOREIGN KEY (merchant_id,target_user_id) REFERENCES merchant_memberships(merchant_id,user_id),
    CHECK (length(trim(event_type)) > 0),
    CHECK (length(trim(resource_type)) > 0)
);
CREATE INDEX idx_security_audit_workspace ON security_audit_events(merchant_id,created_at DESC,id DESC);
CREATE INDEX idx_security_audit_target ON security_audit_events(merchant_id,target_user_id,created_at DESC);
