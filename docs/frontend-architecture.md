# PayRail frontend architecture

## Workspace
Keep Spring Boot at repository root. Use an Angular CLI workspace under frontend/. Start with merchant application and shared-ui/shared-core libraries; add admin, checkout and developer applications when their contracts are ready. Deploy applications independently.

## Framework
Angular standalone components, Angular Material and CDK, TypeScript, SCSS, RxJS and Signals. Use CLI-generated configuration and compatible stable package versions with committed npm lockfile. Use Angular Router lazy routes, HttpClient interceptors, dependency injection and reactive forms. Prefer framework primitives to custom implementations.

## File conventions
Every visual component uses external .ts, .html, .scss and .spec.ts files with matching base names (e.g. settings/settings.ts). No inline templates or styles. Feature-specific logic stays in features; shared libraries expose public APIs. Shared UI must not depend on application features. Shared core must not depend on shared UI.

## Shared UI
Use MatDialog for typed confirmation and reason dialogs, MatSnackBar for centralized feedback, Material tables/paginator/sort for data displays, Material form fields and CDK accessibility utilities. Share loading, empty and error states, page headers and status indicators. Avoid wrapping every Material primitive without a concrete reuse need. Centralize semantic colors, typography and spacing using Material theming and SCSS tokens. Support keyboard navigation and responsive layouts.

## Shared core
Typed API contracts, environment configuration, authentication state, route guards, permission checks, HTTP interceptors and validators. Never embed credentials or production secrets. Restrict credential attachment to configured API origin. Backend remains authoritative for authorization. Design token/session handling before implementing authentication; avoid persistent browser token storage by default. Do not expose real-money functionality.

## Delivery
Generate workspace using Angular CLI, then generate merchant and shared libraries. Commit lockfile and use npm ci in separate frontend CI. Build and test frontend without changing backend Maven workflow. Add other applications incrementally. No deployment until sandbox security and integration gates pass.
