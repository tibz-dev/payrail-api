-- Existing accounts retain their credential lifecycle until explicitly migrated.
ALTER TABLE users ADD COLUMN email_verification_required BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE user_credential_tokens DROP CONSTRAINT user_credential_tokens_purpose_check;
ALTER TABLE user_credential_tokens ADD CONSTRAINT user_credential_tokens_purpose_check
    CHECK (purpose IN ('ACTIVATION', 'PASSWORD_RESET', 'EMAIL_VERIFICATION'));
