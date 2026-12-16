package com.payrail.payment;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.time.Instant;
import java.util.List;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.UUID;

public interface PaymentRepository extends JpaRepository<Payment, UUID> {
    Optional<Payment> findByPaymentRef(String paymentRef);
    Optional<Payment> findByPaymentRefAndMerchantId(String paymentRef, UUID merchantId);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.paymentRef = :ref")
    Optional<Payment> lockByRef(@Param("ref") String ref);

    List<Payment> findTop100ByStatusAndExpiresAtLessThanEqualOrderByExpiresAtAsc(PaymentStatus status, Instant cutoff);

    Optional<Payment> findByCheckoutToken(String checkoutToken);
}