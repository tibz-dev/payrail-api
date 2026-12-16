package com.payrail.payment;

import com.payrail.common.error.ApiException;
import com.payrail.common.id.PublicIdGenerator;
import com.payrail.common.id.RequestHasher;
import com.payrail.merchant.Merchant;
import com.payrail.merchant.MerchantRepository;
import com.payrail.payment.dto.CreatePaymentRequest;
import com.payrail.provider.PaymentProvider;
import org.junit.jupiter.api.Test;
import java.util.Optional;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PaymentServiceTests {
    private final PaymentRepository payments = mock(PaymentRepository.class);
    private final MerchantRepository merchants = mock(MerchantRepository.class);
    private final IdempotencyKeyRepository keys = mock(IdempotencyKeyRepository.class);
    private final RequestHasher hasher = mock(RequestHasher.class);
    private final PaymentService service = new PaymentService(payments, merchants, keys,
        mock(PublicIdGenerator.class), hasher, mock(PaymentProvider.class), mock(PaymentStateMachine.class));
    private final Merchant merchant = mock(Merchant.class);
    private final CreatePaymentRequest request = new CreatePaymentRequest(1000, "ZAR", "order-1", null);

    @Test
    void replayDoesNotCreateAnotherPayment() {
        UUID id = UUID.randomUUID();
        when(merchant.getId()).thenReturn(id);
        when(merchants.lockById(id)).thenReturn(Optional.of(merchant));
        when(hasher.hash(request.toString())).thenReturn("hash");
        Payment original = mock(Payment.class);
        IdempotencyKeyEntity key = mock(IdempotencyKeyEntity.class);
        when(key.getRequestHash()).thenReturn("hash");
        when(key.getPayment()).thenReturn(original);
        when(keys.findByMerchantIdAndIdempotencyKey(id, "retry")).thenReturn(Optional.of(key));
        var result = service.createPayment(merchant, request, "retry");
        assertTrue(result.replayed());
        assertSame(original, result.payment());
        verifyNoInteractions(payments);
    }

    @Test
    void conflictingPayloadDoesNotCreatePayment() {
        UUID id = UUID.randomUUID();
        when(merchant.getId()).thenReturn(id);
        when(merchants.lockById(id)).thenReturn(Optional.of(merchant));
        when(hasher.hash(request.toString())).thenReturn("new-hash");
        IdempotencyKeyEntity key = mock(IdempotencyKeyEntity.class);
        when(key.getRequestHash()).thenReturn("old-hash");
        when(keys.findByMerchantIdAndIdempotencyKey(id, "retry")).thenReturn(Optional.of(key));
        assertThrows(ApiException.class, () -> service.createPayment(merchant, request, "retry"));
        verifyNoInteractions(payments);
    }

    @Test
    void blankKeyIsRejectedBeforePersistence() {
        assertThrows(ApiException.class, () -> service.createPayment(merchant, request, " "));
        verifyNoInteractions(payments, merchants, keys);
    }

    @Test
    void unsupportedCurrencyIsRejectedBeforePersistence() {
        var invalid = new CreatePaymentRequest(1000, "USD", "order-1", null);
        assertThrows(ApiException.class, () -> service.createPayment(merchant, invalid, "retry"));
        verifyNoInteractions(payments, merchants, keys);
    }
}
