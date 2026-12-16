package com.payrail.payment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record CreatePaymentRequest(
        @Positive(message = "Amount must be greater than zero") long amount,
        @NotBlank @Size(min = 3, max = 3) String currency,
        @NotBlank @Size(max = 255) String reference,
        @Size(max = 500) String description
) {}