package com.payrail.ledger;

import com.payrail.payment.Payment;
import com.payrail.payment.PaymentStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;
import java.util.UUID;

@Service
public class LedgerService {
    private final JdbcTemplate jdbc;

    public LedgerService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void postPaymentSuccess(Payment payment) {
        if (payment.getStatus() != PaymentStatus.SUCCESS || payment.getAmountMinor() <= 0) {
            throw new IllegalStateException("Only successful positive payments can be posted");
        }
        String currency = payment.getCurrency();
        UUID merchant = payment.getMerchant().getId();
        jdbc.update("""
            INSERT INTO ledger_accounts (merchant_id, account_type, currency)
            VALUES (NULL, 'CLEARING', ?)
            ON CONFLICT (account_type, currency) WHERE merchant_id IS NULL DO NOTHING
            """, currency);
        jdbc.update("""
            INSERT INTO ledger_accounts (merchant_id, account_type, currency)
            VALUES (?, 'MERCHANT_PAYABLE', ?)
            ON CONFLICT (merchant_id, account_type, currency) WHERE merchant_id IS NOT NULL DO NOTHING
            """, merchant, currency);
        int inserted = jdbc.update("""
            INSERT INTO ledger_entries (payment_id, account_id, entry_type, amount_minor, currency)
            SELECT ?, id, 'DEBIT', ?, currency FROM ledger_accounts
            WHERE merchant_id IS NULL AND account_type = 'CLEARING' AND currency = ?
            UNION ALL
            SELECT ?, id, 'CREDIT', ?, currency FROM ledger_accounts
            WHERE merchant_id = ? AND account_type = 'MERCHANT_PAYABLE' AND currency = ?
            """, payment.getId(), payment.getAmountMinor(), currency,
                 payment.getId(), payment.getAmountMinor(), merchant, currency);
        if (inserted != 2) throw new IllegalStateException("Incomplete ledger posting");
    }
}
