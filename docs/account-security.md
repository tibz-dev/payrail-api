# Account security and notifications

Membership removal is soft deletion. Preserve financial records and audit history.
Bulk operations must be bounded (maximum 100 distinct IDs), transactional, tenant-scoped, and reject the entire request if any target is invalid. Lock merchant before mutation. Never remove, restrict or downgrade the existing owner. Require explicit reason for restrictions and audit actor, targets and outcome.

Blocks may expire; bans require explicit revocation. Check restrictions at login and on every authenticated request. Revoke affected sessions. Restoration must not resurrect revoked tokens.

Device management will use random first-party device identifiers and server-side session records, not covert hardware fingerprinting. Device restrictions are merchant-scoped. IP restrictions are temporary, use trusted proxy configuration and must account for shared networks. Do not automatically ban an account solely because of IP or device similarity. Platform-wide abuse controls require a separate privileged operator boundary and review process.

Notifications are scoped to recipient and merchant. Never include credentials, tokens or sensitive payment data. Implement inbox, unread count and read updates. Security emails for blocked users require an independent delivery channel; in-app notifications alone are insufficient. Email outbox, preferences, retention and delivery retries remain future work.

V10 and V11 are additive schema changes. Restriction enforcement is added to the JWT filter; login enforcement, session revocation, administrative endpoints and tests remain outstanding. No team access until isolation and authorization tests pass.
