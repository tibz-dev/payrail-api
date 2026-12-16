# Identity management sandbox release checklist

Scope: simulated payments only. Do not enable real-money processing.

## Verified baseline
- CI passed at e914681, including audit workspace isolation tests.
- SecurityConfig explicitly protects audit, device, team, role and personal session routes.
- Unmatched routes and internal mock provider routes are denied.

## Configuration
- PAYRAIL_IDENTITY_TEAM_ACCESS_ENABLED=false until team access is validated.
- PAYRAIL_IDENTITY_SESSIONS_ENABLED=false until frontend supplies a stable random device UUID and device name on login. Enabling rejects legacy JWTs.
- PAYRAIL_EMAIL_ENABLED=false until email delivery is configured and tested.
- PAYRAIL_RECOVERY_OUTBOX_KEY: securely provision a base64-encoded 32-byte key; required for new registration and provisioning.
- RESEND_API_KEY, PAYRAIL_EMAIL_FROM, PAYRAIL_FRONTEND_URL: configure in deployment secrets; frontend URL must be HTTPS origin.
- JWT_SECRET: securely provision a strong non-default secret.
- DATABASE_URL, DB_USERNAME, DB_PASSWORD: use isolated sandbox credentials. Rotate any previously exposed credentials.

## Release gates (not yet verified)
- Review migrations V8–V16 on a disposable database, including upgrade from V7 and rollback/recovery plan.
- Verify HTTP-level audit permission enforcement and valid API-key isolation.
- Test new registration, activation, password recovery and email delivery end to end.
- Test session expiry, bulk revocation, concurrent restrictions and notification deduplication.
- Verify scheduling and worker configuration.
- Resolve password whitespace validation and profile error handling.
- Review rate limiting, CORS, secret validation, audit retention and operational monitoring.
- Verify payment and webhook sandbox flows.
- Obtain approval before merge and deployment.

## Frontend contract
- GET /api/v1/users/me
- GET /api/v1/users/me/devices
- GET /api/v1/users/me/sessions
- DELETE /api/v1/users/me/sessions/{id}
- POST /api/v1/users/me/sessions/revoke-all
- GET /api/v1/merchant/users
- GET /api/v1/merchant/roles
- GET /api/v1/merchant/devices
- GET /api/v1/merchant/audit-logs
- GET /api/v1/notifications
- GET /api/v1/notifications/unread-count

Use server-side permission checks as authoritative. Never expose secrets in browser logs or audit messages. Device identifiers are client registrations, not physical hardware identity.
