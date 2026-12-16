package com.payrail.payment;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import java.time.Instant;

@Configuration
@EnableScheduling
public class PaymentExpiryJob {
    private final PaymentRepository repository;
    private final PaymentExpiryService expiryService;

    public PaymentExpiryJob(PaymentRepository repository, PaymentExpiryService expiryService) {
        this.repository = repository;
        this.expiryService = expiryService;
    }

    @Scheduled(fixedDelayString = "${payrail.expiry.interval-ms:60000}")
    public void expirePendingPayments() {
        Instant cutoff = Instant.now();
        for (Payment payment : repository.findTop100ByStatusAndExpiresAtLessThanEqualOrderByExpiresAtAsc(
                PaymentStatus.PENDING, cutoff)) {
            expiryService.expire(payment.getPaymentRef(), cutoff);
        }
    }
}
