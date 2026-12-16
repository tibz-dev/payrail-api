package com.payrail.payment;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;

@Service
public class PaymentExpiryService {
    private final PaymentRepository repository;
    private final PaymentStateMachine stateMachine;

    public PaymentExpiryService(PaymentRepository repository, PaymentStateMachine stateMachine) {
        this.repository = repository;
        this.stateMachine = stateMachine;
    }

    @Transactional
    public void expire(String ref, Instant cutoff) {
        repository.lockByRef(ref).ifPresent(payment -> {
            if (payment.getStatus() == PaymentStatus.PENDING &&
                    !payment.getExpiresAt().isAfter(cutoff)) {
                stateMachine.transition(payment, PaymentStatus.EXPIRED);
            }
        });
    }
}
