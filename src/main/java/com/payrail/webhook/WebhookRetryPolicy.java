package com.payrail.webhook;

import java.time.Duration;
import java.util.Optional;

public final class WebhookRetryPolicy {
    public static final int MAX_ATTEMPTS = 8;
    private WebhookRetryPolicy() {}

    public static Optional<Duration> delayAfterFailure(int attempt) {
        if (attempt < 1) throw new IllegalArgumentException("Attempt must be positive");
        if (attempt >= MAX_ATTEMPTS) return Optional.empty();
        return Optional.of(Duration.ofMinutes(1L << (attempt - 1)));
    }

    public static boolean isSuccessful(int status) {
        return status >= 200 && status < 300;
    }
}
