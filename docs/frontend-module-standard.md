# PayRail module standard

Every domain separates data-access (typed API adapters, models, stores), features (page workflows), and ui (presentational components). Use standalone Angular components with separate TS, HTML, SCSS and tests. Shared-core must not depend on shared-ui or merchant features. Shared-ui must not depend on merchant features. Components must not call HttpClient directly. Domain API adapters use ApiService; stores own request state and coordinate cancellation with switchMap or equivalent. Authentication is cross-cutting shared-core infrastructure.

## Pagination
Use server-side pagination for growing collections. Default 25 rows, options 10, 25, 50, 100. Reset page index when filters, search, sort or page size changes. Debounce search and cancel stale requests. Preserve filters in route query parameters where appropriate, excluding sensitive values. Use stable server ordering with unique tie-breaker and allowlisted sort/filter fields. Enforce authorization and bounds on the server. Never infer total count from a full page. Existing offset/limit endpoints without totals use previous/next navigation and an explicit hasNext strategy; do not fabricate totals. Prefer cursor pagination for large or rapidly changing event streams. Numbered Material paginator requires an actual server total. New list contracts should expose items and total for bounded offset queries, or items and nextCursor for cursor queries. Backend and frontend contracts must be tested together. No real-money operations.

Existing modules must migrate incrementally; this standard is not a claim that all endpoints support pagination today.

## Dedicated record details
Every record-oriented management module must provide a separately routed details feature with its own TS, HTML, SCSS and tests, typed data access, permission checks, loading/error states and a link back to its list. Use dialogs for bounded actions, not as the only record details view. Never expose secret credentials in details pages. Add backend scoped detail endpoints where missing.
