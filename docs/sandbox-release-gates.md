# PayRail v0.1.0-alpha release gates

Simulated payments only. No live financial processing or real card data.

## Hosting configuration
- Activate SPRING_PROFILES_ACTIVE=sandbox.
- DATABASE_URL must be a PostgreSQL JDBC URL with sslmode=verify-full; use a dedicated sandbox database and rotate previously exposed credentials.
- Set DB_USERNAME, DB_PASSWORD, JWT_SECRET (strong random value, at least 32 bytes), PAYRAIL_RECOVERY_OUTBOX_KEY (base64 of 32 random bytes) in hosting secrets, never in Git or frontend configuration.
- Configure RESEND_API_KEY, PAYRAIL_EMAIL_FROM and PAYRAIL_FRONTEND_URL=https://payrail.tebatsoseshayi.co.za before enabling PAYRAIL_EMAIL_ENABLED.
- Keep team and session flags disabled until tested on an isolated sandbox. Enable sessions only after verifying login, expiry and revocation; enable team access only after permission and isolation checks.
- Keep outbound webhook delivery disabled until reviewed.
- Health check GET /health; expect 200 UP, database failure 503 DOWN.
- Use same-origin frontend API proxy; do not enable unrestricted CORS.
- Vercel frontend and Render backend: automatic deployment from main only, no feature branch deployments. Require passing CI and approval before merging.

## Required verification before public release
- Latest exact release commit passes backend and production frontend CI.
- Verify migration upgrade and fresh database startup, backups and restore procedure.
- Verify sandbox profile starts with valid secrets and fails with invalid settings.
- Verify valid API-key isolation, session revocation, team access, audit and notification scoping.
- Verify registration, activation and password recovery with test email recipients.
- Configure abuse prevention/rate limits for public auth and checkout endpoints.
- Verify sandbox payment lifecycle, webhook policy, HTTPS and browser deep links.
- Verify health checks and operational monitoring without leaking secrets.
- Review hosting plan eligibility, limits and sleeping-instance behavior.
- Obtain explicit approval before merging to main and deploying.

No release gate is considered passed merely because code was committed.
