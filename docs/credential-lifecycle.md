# Credential lifecycle

Applies to all user identities, including merchant owners, invited members and future platform operators. API keys have a separate lifecycle.

Never email passwords or expose them to administrators. For provisioned accounts generate an unusable random credential hash, mark password_change_required, and deliver a single-use activation link directly to the verified recipient. Existing invitation acceptance already lets new users establish their own password. Self-registration currently establishes a password directly; email verification remains required before production.

Proposed endpoints:
- POST /api/v1/auth/forgot-password: uniform response regardless of account existence, rate limited by account and network.
- POST /api/v1/auth/reset-password: validate hashed token, purpose, expiry and credential version; consume atomically with password update.
- POST /api/v1/users/me/change-password: authenticated, verify current password, update credentials.
- POST /api/v1/auth/activate: single-use activation token.
- POST /api/v1/merchant/users/{id}/request-password-reset: owner-authorized request, never returns recovery token.

Use 256-bit random tokens, SHA-256 hashes, 15-minute reset lifetime and 24-hour activation lifetime. Use HTTPS links with configured trusted frontend origin, no third-party analytics on recovery pages. Do not log tokens or passwords. Email delivery must use a configured provider, with protected short-lived delivery payloads and retry handling. Passwords must be hashed with the configured encoder and validated for length and encoder limits.

Increment credential_version on password change/reset; bind JWTs and sessions to the version and reject stale versions on every authenticated request. Revoke outstanding recovery tokens and sessions atomically. Mandatory change accounts cannot obtain normal dashboard access. Recovery must not remove merchant restrictions. Send security notifications after credential changes.

V13 is schema only. Endpoint implementation, token issuance, email transport, JWT version enforcement, forced-change gating, audit and integration tests remain pending. Do not enable team access or deploy as production until these controls are verified.
