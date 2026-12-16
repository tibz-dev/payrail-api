package com.payrail.webhook;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class WebhookHttpTransportTests {
    private final WebhookHttpTransport transport =
        new WebhookHttpTransport("https://example.com/payrail");

    @Test
    void approvedDestinationAccepted() {
        assertEquals("example.com", transport.validate("https://example.com/payrail").getHost());
    }

    @Test
    void unapprovedDestinationRejected() {
        assertThrows(IllegalArgumentException.class, () -> transport.validate("https://example.org/payrail"));
    }

    @Test
    void insecureSchemeRejected() {
        assertThrows(IllegalArgumentException.class, () -> transport.validate("http://example.com/payrail"));
    }

    @Test
    void emptyAllowlistRejectsAllDestinations() {
        assertThrows(IllegalArgumentException.class,
            () -> new WebhookHttpTransport("").validate("https://example.com/payrail"));
    }
}
