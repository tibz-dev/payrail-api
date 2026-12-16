package com.payrail.webhook;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

@Component
public class WebhookHttpTransport {
    private final Set<String> allowedDestinations;
    private final HttpClient client = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(5))
        .followRedirects(HttpClient.Redirect.NEVER).build();

    public WebhookHttpTransport(@Value("${payrail.webhook.allowed-destinations:}") String destinations) {
        allowedDestinations = Arrays.stream(destinations.split(","))
            .map(String::trim).filter(s -> !s.isEmpty()).collect(Collectors.toUnmodifiableSet());
    }

    public URI validate(String destination) {
        URI uri = URI.create(destination);
        if (!"https".equals(uri.getScheme()) || uri.getHost() == null ||
            uri.getRawUserInfo() != null || uri.getRawFragment() != null ||
            (uri.getPort() != -1 && uri.getPort() != 443) ||
            !allowedDestinations.contains(destination)) {
            throw new IllegalArgumentException("Webhook destination is not approved");
        }
        return uri;
    }

    public int deliver(String destination, String eventId, byte[] payload, byte[] secret)
            throws java.io.IOException, InterruptedException {
        URI uri = validate(destination);
        long timestamp = Instant.now().getEpochSecond();
        HttpRequest request = HttpRequest.newBuilder(uri)
            .timeout(Duration.ofSeconds(10))
            .header("Content-Type", "application/json")
            .header("X-PayRail-Event-Id", eventId)
            .header("X-PayRail-Timestamp", Long.toString(timestamp))
            .header("X-PayRail-Signature", WebhookSigner.sign(secret, timestamp, payload))
            .POST(HttpRequest.BodyPublishers.ofByteArray(payload)).build();
        return client.send(request, HttpResponse.BodyHandlers.discarding()).statusCode();
    }
}
