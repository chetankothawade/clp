# Loyalty Program

## Overview

The loyalty program enables retail customers to earn, track, and redeem loyalty points.

## User Story

As a retail customer, I want to earn and track loyalty points so that I can redeem rewards.

## Functional Requirements

- Display a loyalty points summary on the landing page.
- Support basic point earning through purchases.
- Provide a manual points-entry form until purchase integration is available.
- Provide a static reward summary based on item classifications and redemption history.
- Allow customers to register and log in.

## Technology Stack

| Area | Technology |
| --- | --- |
| Backend | Node.js 20+, Express 5, Sequelize 6, Zod, Pino, Morgan, Helmet, Jest, `node:test` |
| Frontend | React (in sibling `frontend/` workspace) |
| Database | PostgreSQL (one database per service: `auth_db`, `product_db`, `loyalty_db`, `admin_db`) |

## Technical Requirements

| Area | Expectation |
| --- | --- |
| Architecture | Independent, loosely coupled microservices with synchronous REST APIs and asynchronous messaging where needed. |
| Logging | Structured logging with appropriate levels such as `INFO`, `DEBUG`, and `ERROR`. |
| Performance | Database optimization through indexing and query optimization, plus basic load testing. |
| Validation | Strong client-side and server-side validation, input sanitization, and protection against common vulnerabilities. |
| Exception handling | Graceful error handling with specific and global handlers and standardized error responses. |
| Testing | Unit tests with high code coverage and mocking frameworks. |
| Security | Authentication, for example JWT, and role-based access control. |
| Code quality | Coding standards, best practices, design patterns, and static code analysis, for example SonarQube. |
| Configuration | Use property files, JSON configuration, database configuration, and environment configuration as appropriate. Sensitive data must be encrypted. |

## Current Repository Assessment

The following assessment reflects the current `backend/` microservices workspace.

| Area | Status | Evidence |
| --- | --- | --- |
| User authentication and account lifecycle | Satisfied | Register, login, forgot/reset password, logout, and user management are implemented in `auth-service` (`bcryptjs` hashing, SHA-256 reset tokens, `super_admin` isolation). |
| Purchase-based points earning | Satisfied | Purchase creation, `Idempotency-Key` enforcement, product snapshots, and integer-cent points calculation are implemented in `loyalty-service` via internal REST calls to `product-service`. |
| Reward catalog and redemption | Satisfied | Rewards and redemptions enforce availability, stock row locking (`FOR UPDATE`), and advisory-locked point-balance checks. |
| Customer loyalty overview | Satisfied | `GET /api/v1/dashboard` summarizes earned/redeemed/available points, item-type breakdowns, and redemption history. |
| Security, validation, and logging | Satisfied (Partial for token revocation) | Gateway JWT verification (`RS256`/`ES256` enforced in production), path-traversal guard, `X-User-Role` verification, Zod validation, fail-closed permissions, upload magic-byte checks, CMS HTML sanitization, rate limiting, and Pino/Morgan redaction are implemented. Stateful refresh/revocation lists are not yet implemented. |
| Performance and database indexing | Partial | Service index migrations, PostgreSQL `statement_timeout` / `idle_in_transaction_session_timeout`, gateway response streaming, edge compression, parallel queries, and asymmetric JWT verification caching are implemented. Redis caching, `pg_trgm` search indexes, materialized point balances, and load testing remain pending. |
| UI/front-end experience | Outside `backend/` scope | `backend/` contains backend services only; the React client lives in the sibling `frontend/` directory at the repository root. |
| Microservices architecture | Partial (Sync REST implemented) | Implemented as an npm-workspaces monorepo (`api-gateway`, `auth-service`, `product-service`, `loyalty-service`, `admin-service`, `@loyalty/shared`) with isolated databases and synchronous REST (`Loyalty -> Product`). Asynchronous messaging/queues (e.g., email dispatch) are not yet implemented. |
| Configuration and secrets | Partial | Environment-based configuration (`.env.local` / `.env.example`), optional PostgreSQL TLS (`DB_SSL`), and hashed credentials/tokens are implemented; application-level column encryption and external secret management (KMS/Vault) are deployment-level concerns. |
| Advanced operational quality tooling | Partial | ESLint (`eslint-plugin-security`, `eslint-plugin-n`), Jest, and `node:test` are configured; SonarQube, CI/CD, and load-testing pipelines are not evidenced. |

### Recorded Test Result

Verified workspace test run across all five services (unit, controller, middleware, route integration, and contract tests using mocks):

- `@loyalty/admin-service`: 3 suites passed, 7 of 7 tests passing.
- `@loyalty/api-gateway`: 7 of 7 tests passing (`node --test`).
- `@loyalty/auth-service`: 10 suites passed, 29 of 29 tests passing.
- `@loyalty/loyalty-service`: 7 suites passed, 23 of 23 tests passing.
- `@loyalty/product-service`: 6 suites passed, 17 of 17 tests passing.
- **Total:** 33 suites/files, **83 of 83 tests passing** (live PostgreSQL integration and load tests remain to be run against a live DB).

## Summary

The `backend/` microservices architecture and core loyalty APIs, security controls, and baseline performance optimizations are implemented and verified by unit/contract tests. Remaining work is concentrated in live PostgreSQL migration/E2E testing, Redis caching/rate-limit storage, stateful JWT revocation, asynchronous email/event queues, and CI/load-testing pipelines.
