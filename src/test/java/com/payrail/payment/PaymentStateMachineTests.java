package com.payrail.payment;

import com.payrail.common.error.ApiException;
import com.payrail.ledger.LedgerService;
import com.payrail.webhook.PaymentEventOutbox;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PaymentStateMachineTests {
    private final PaymentEventRepository events = mock(PaymentEventRepository.class);
    private final LedgerService ledger = mock(LedgerService.class);
    private final PaymentEventOutbox outbox = mock(PaymentEventOutbox.class);
    private final PaymentStateMachine machine = new PaymentStateMachine(events, ledger, outbox);
    private final Payment payment = mock(Payment.class);

    @Test
    void failureNeverPostsSuccessLedger() {
        when(payment.getStatus()).thenReturn(PaymentStatus.PROCESSING);
        machine.transition(payment, PaymentStatus.FAILED);
        verifyNoInteractions(ledger);
        verify(outbox).append(payment, PaymentStatus.FAILED);
    }

    @Test
    void duplicateSuccessRejectedBeforePosting() {
        when(payment.getStatus()).thenReturn(PaymentStatus.SUCCESS);
        assertThrows(ApiException.class, () -> machine.transition(payment, PaymentStatus.SUCCESS));
        verifyNoInteractions(events, ledger, outbox);
    }

    @Test
    void pendingCannotJumpToSuccess() {
        when(payment.getStatus()).thenReturn(PaymentStatus.PENDING);
        assertThrows(ApiException.class, () -> machine.transition(payment, PaymentStatus.SUCCESS));
        verifyNoInteractions(events, ledger, outbox);
    }

    @Test
    void ledgerFailurePreventsOutboxAppend() {
        when(payment.getStatus()).thenReturn(PaymentStatus.PROCESSING);
        doThrow(new IllegalStateException("posting failed")).when(ledger).postPaymentSuccess(payment);
        assertThrows(IllegalStateException.class, () -> machine.transition(payment, PaymentStatus.SUCCESS));
        verifyNoInteractions(outbox);
    }
}
