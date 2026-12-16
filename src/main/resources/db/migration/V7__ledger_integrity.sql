CREATE UNIQUE INDEX uq_ledger_platform_account
    ON ledger_accounts(account_type, currency) WHERE merchant_id IS NULL;
CREATE UNIQUE INDEX uq_ledger_merchant_account
    ON ledger_accounts(merchant_id, account_type, currency) WHERE merchant_id IS NOT NULL;
-- Sandbox supports exactly one debit and one credit per successful payment.
CREATE UNIQUE INDEX uq_ledger_payment_side ON ledger_entries(payment_id, entry_type);
