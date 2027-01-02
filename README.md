# PayRail

Developer-first payment orchestration platform for South African merchants.

## Overview

PayRail is an API-first payment orchestration platform designed to provide
merchants and developers with a unified payment integration, checkout
experience, transaction lifecycle and webhook system.

The MVP currently uses simulated payment processing and does not move real
money.

## MVP

The MVP allows a merchant to:

- Register an account
- Generate API credentials
- Create payment requests
- Generate hosted checkout sessions
- Simulate payment outcomes
- Track payment status
- Receive webhooks
- View transactions
- View basic payment ledger information

## Architecture

```text
Merchant
   |
   v
PayRail API
   |
   +-- Merchant Service
   +-- Payment Service
   +-- Checkout
   +-- Webhook Service
   +-- Ledger
   |
   v
Payment Provider
   |
   v
Mock Payment Provider

## Public developer documentation

The public website includes `/api-docs` with overview, API concepts, a first
request tutorial (Java, C#, Python, Node.js), troubleshooting and Swagger links.
The credential-free endpoint `GET /health` returns `200 {"status":"UP"}` or
`503 {"status":"DOWN"}`. Vercel and the Angular development proxy route
`/health` to the backend; the documentation examples use the configured Render host.

The public Swagger UI (`/swagger-ui/index.html`) and OpenAPI JSON
(`/v3/api-docs`) document only this read-only health endpoint. Protected
workspace and internal operations are outside the public reference.
PayRail uses simulated payment processing; never submit real financial data.
