ALTER TABLE webhook_delivery_jobs ADD COLUMN attempt_limit INT NOT NULL DEFAULT 8;
ALTER TABLE webhook_delivery_jobs ADD COLUMN replay_count INT NOT NULL DEFAULT 0;
ALTER TABLE webhook_delivery_jobs ADD CONSTRAINT webhook_attempt_budget CHECK (attempt_limit >= attempt_count AND replay_count >= 0);
