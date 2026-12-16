# Identity and access management

V8 introduces merchant memberships and backfills existing owners. It does not grant new access or change authentication. Existing merchant ownership remains authoritative until the authorization cutover.

## Implementation order

1. Add merchant-scoped roles and permission assignments with composite foreign keys preventing cross-merchant assignments.
2. Update registration to create membership and owner assignment atomically.
3. Replace merchant-only JWTs with user and merchant identity, reject legacy tokens at cutover, and check active membership and permissions on every protected request. Keep API key authentication separate.
4. Implement team invitations with expiring single-use hashed tokens, role management and deactivation. Protect ownership and prevent privilege escalation.
5. Add revocable sessions, refresh token rotation and user-visible device labels. Device metadata is informational, not proof of identity.
6. Add merchant-scoped audit events without credentials or tokens.
7. Integrate frontend with authorization-aware navigation; enforce all permissions server-side.

## Release gates

Test existing-owner migration, new registration, tenant isolation, disabled membership, stale tokens, privilege escalation, last-owner protection and API key separation against disposable PostgreSQL. Do not enable team access until authorization tests pass. Use synthetic sandbox data only. No live payments.

Proposed frontend: Next.js and TypeScript at payrail.tebatsoseshayi.co.za. Hosting and DNS remain unconfigured.
