# PayRail sandbox webhooks

Delivery is disabled by default. Operators must configure approved destinations and signing keys before enabling it.

## Configuration

- PAYRAIL_WEBHOOK_DELIVERY_ENABLED=true
- PAYRAIL_WEBHOOK_ALLOWED_DESTINATIONS=https://merchant.example/webhooks
- PAYRAIL_WEBHOOK_KEY_EXAMPLE: base64-encoded random key of at least 32 bytes

Subscriptions are currently operator-managed database records. A merchant-facing registration API is not yet available.

Only approve HTTPS destinations controlled by the intended recipient. Deploy with outbound network restrictions that block private, loopback, link-local and infrastructure metadata destinations. The application allowlist is not a complete defense against DNS rebinding or compromised DNS.

## Signature verification

Use the raw HTTP request body without reserializing JSON. Compute HMAC-SHA256 using the decoded signing key over the UTF-8 timestamp, a period, and the original body bytes. Compare the lowercase hexadecimal result against X-PayRail-Signature using constant-time comparison.

Reject timestamps outside a five-minute tolerance and deduplicate using the event ID. Record the event ID durably alongside the merchant-side processing result before returning a successful HTTP status.

## Delivery semantics

Delivery is at least once, not exactly once. HTTP 2xx acknowledges a delivery. Other responses and transport failures are retried up to eight claimed attempts, with exponential delays of 1, 2, 4, 8, 16, 32 and 64 minutes. A worker crash may consume an attempt without a recorded HTTP response. Delivery jobs that exhaust their attempts enter DEAD_LETTER.

Events are immutable and retries retain the same event ID. Manual replay is not yet exposed.

## Scope

This is a simulated payment platform. No real funds are processed. End-to-end delivery, database concurrency and recovery tests are required before release.
