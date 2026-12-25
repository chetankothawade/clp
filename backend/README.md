# Customer Loyalty Program — Backend

A microservices-based **Customer Loyalty Program** backend built with Node.js, Express, and PostgreSQL. The repository is organized as a **npm-workspaces monorepo** where each domain is an independently deployable service behind a single public **API Gateway**.

## Overview

The architecture follows a **gateway-first** microservices pattern:

- The **API Gateway** is the only public entry point for clients.
- Downstream services own their business logic, databases, migrations, and seeders.
- Services communicate via REST only when needed (e.g., Loyalty → Product for purchase details).
- **Auth Service** is the single JWT issuer; the gateway verifies tokens and forwards trusted identity headers.
- Each service connects **only** to its own database.

## Services

| Service | Responsibility | Default Port | Database |
| --- | --- | --- | --- |
| `api-gateway` | Public entry point, routing, JWT verification, CORS, rate limiting, request IDs, logging, circuit breaking | `8000` | — |
| `auth-service` | Authentication, user accounts, roles, permissions, modules, JWT issuance | `8001` | `auth_db` |
| `product-service` | Product catalog, categories, purchase pricing details | `8002` | `product_db` |
| `loyalty-service` | Purchases, rewards, redemptions, dashboard, point balance | `8003` | `loyalty_db` |
| `admin-service` | CMS/editor content management, administrative workflows, uploads | `8004` | `admin_db` |

## Monorepo Layout

```text
backend/
  apps/
    api-gateway/          # Public API gateway (src/proxy/, src/middlewares/, src/utils/)
    auth-service/         # Authentication & auth database
    product-service/      # Products & categories
    loyalty-service/      # Purchases, rewards, redemptions
    admin-service/        # CMS / editor / admin
  packages/
    shared/               # @loyalty/shared utilities, middlewares & app/server bootstrap
  infra/
    k8s/                  # Kubernetes manifests (reserved)
  Dockerfile              # Shared multi-stage workspace image
  docs/                   # Architecture & operations docs
  uploads/                # Uploaded files (images, docs, etc.)
  postman_collection.json # Sample API requests
```

- `apps/` — runnable domain services.
- `packages/shared/` — shared logger, response helpers, error handling, token utilities, pagination, base classes, middleware factories, and app/server bootstrap helpers.
- `infra/` — Kubernetes manifest templates (`k8s/`); consolidated full-stack Docker Compose orchestration lives at `../infra/docker/`.
- `docs/` — migration guide, loyalty program details, and testing/operations notes.

### Shared package (`@loyalty/shared`)

`packages/shared` exports common utilities, middleware factories, and service bootstrap helpers used across services:

- `logger` / `getServiceEnv` (Pino logger with sensitive-field redaction)
- `sendResponse`, `sendListResponse`, `handleError`
- `asyncHandler`, `requestId`
- `signToken`, `verifyToken` (with production `RS256`/`ES256` enforcement and bounded asymmetric verification cache)
- `BaseService`, `BaseRepository`
- `getPaginationParams`, `buildPaginationMeta`
- `getAppTimezone`, `initializeAppTimezone`
- `createIsAuthenticated`, `authorizeRoles`, `createErrorHandler`, `createValidateRequest`
- Individual middleware helpers: `createCorsOptions`, `createCompressionMiddleware`, `createRateLimiter`, `createRequestLogger`, `createI18nMiddleware`, `apiCacheHeaders`, `verifyUploadedImage`
- App & lifecycle helpers: `createServiceApp`, `configureHttpServer`, `startService`

## Prerequisites

- **Node.js** 20+ (the services use `node --watch` and modern ESM features)
- **npm** 9+ (npm workspaces)
- **PostgreSQL** 14+ (one database per service)

## Getting Started

### 1. Install dependencies

```bash
npm install
```

This installs all workspace dependencies (all `apps/*` and `packages/*`).

### 2. Configure environment

Each service reads its own environment file. Both the server entry point and database configuration load `.env.local` by default (overridable via `DOTENV_CONFIG_PATH`). Copy each service's `.env.example` template to `.env.local` for local development (`.env.*` files other than `.env.example` are gitignored).

Example `.env.local` for a service:

```bash
PORT=8003
NODE_ENV=development
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=loyalty_db
DB_USER=postgres
DB_PASS=postgres
DB_DIALECT=postgres
CLIENT_ORIGIN=http://localhost:3060,http://localhost:3000,http://localhost:5173
```

### 3. Run migrations and seeders

Database commands can be run either from the repository root (applies the command to **all** services sequentially) or inside a specific service folder (only that service):

```bash
# From the repository root — runs db:migrate in every service that supports it
npm run db:migrate
npm run db:seed

# From a service folder, e.g. apps/loyalty-service — only that service
cd apps/loyalty-service
npm run db:migrate
npm run db:seed
```

Available root-level convenience scripts: `db:migrate`, `db:migrate:undo`, `db:seed`, `db:seed:undo`. Each runs the same-named script across all workspaces (`--workspaces --if-present`), so the API gateway and shared package (which have no `db:*` scripts) are safely skipped.

Seeder order matters for demo data. Run migrations first, then seed `auth-service` and `product-service` before `loyalty-service`, because loyalty demo purchases/redemptions resolve real user UUIDs from `auth_db` and real product UUIDs from `product_db`.

If you seed services individually, use this order:

```bash
npm --workspace apps/auth-service run db:seed
npm --workspace apps/product-service run db:seed
npm --workspace apps/loyalty-service run db:seed
npm --workspace apps/admin-service run db:seed
```

### 4. Start the services

From the repository root (`backend/`), you can start all services together or start each service individually:

```bash
npm run dev           # Start all services in dev mode (nodemon / node --watch)
npm start             # Start all services with Node.js

npm run dev:gateway   # API gateway        -> http://localhost:8000
npm run dev:auth      # auth-service        -> http://localhost:8001
npm run dev:product   # product-service     -> http://localhost:8002
npm run dev:loyalty   # loyalty-service     -> http://localhost:8003
npm run dev:admin     # admin-service       -> http://localhost:8004

npm run start:gateway # Production start per service
npm run start:auth
npm run start:product
npm run start:loyalty
npm run start:admin
```

> The gateway proxies to downstream services using the `*_SERVICE_URL` environment variables (defaults: `8001`–`8004`). Start at least the gateway and the target service(s) you want to reach.

For full Postman coverage, keep all downstream services running with the gateway. Confirm each health endpoint returns `200`:

```text
GET http://localhost:8000/health  # gateway
GET http://localhost:8001/health  # auth-service
GET http://localhost:8002/health  # product-service
GET http://localhost:8003/health  # loyalty-service
GET http://localhost:8004/health  # admin-service
```

### Service lifecycle commands

Each service supports the following common scripts (run from inside the service folder):

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start with hot reload (nodemon) |
| `npm start` | Start the server |
| `npm test` | Run unit/integration tests |
| `npm run lint` | Run ESLint |
| `npm run lint:fix` | Auto-fix lint issues |
| `npm run db:migrate` | Run database migrations |
| `npm run db:migrate:undo` | Undo the last migration |
| `npm run db:seed` | Run all seeders |
| `npm run db:seed:undo` | Undo all seeders |
| `npm run postman:generate` | Regenerate local Postman collection |

Legacy data migration scripts (for migrating from the previous monolith):

- `auth-service`: `npm run db:migrate:legacy-auth`
- `product-service`: `npm run db:migrate:legacy-product`
- `loyalty-service`: `npm run db:migrate:legacy-loyalty`
- `admin-service`: `npm run db:migrate:legacy-cms`

## Environment Configuration

Common environment variables across services:

| Variable | Description | Default |
| --- | --- | --- |
| `PORT` | HTTP port for the service | Service-specific (8000–8004) |
| `NODE_ENV` | `development` / `test` / `production` | `development` |
| `DB_HOST` / `DB_HOSTNAME` | PostgreSQL host | `127.0.0.1` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_NAME` / `DB_DATABASE` | Database name | Service-specific (`*_db`) |
| `DB_USER` / `DB_USERNAME` | Database user | `postgres` |
| `DB_PASS` / `DB_PASSWORD` | Database password | `postgres` |
| `DB_DIALECT` | Sequelize dialect | `postgres` |
| `DB_LOGGING` | Enable SQL logging (`true`/`false`, disabled in production) | `false` |
| `DB_SSL` / `DB_SSL_REJECT_UNAUTHORIZED` | Enable PostgreSQL TLS (defaults on in production) | `false` (dev) / `true` (prod) |
| `DB_STATEMENT_TIMEOUT_MS` | PostgreSQL query statement timeout (ms) | `15000` |
| `DB_IDLE_TX_TIMEOUT_MS` | PostgreSQL idle-in-transaction timeout (ms) | `30000` |
| `DB_LOCK_TIMEOUT_MS` | PostgreSQL lock wait timeout (ms) | `4000` |
| `APP_TIMEZONE` | Process timezone configured at startup | `Asia/Kolkata` |
| `CLIENT_ORIGIN` | Allowed CORS origin(s), comma-separated (required outside dev/test) | `http://localhost:5173` (dev/test) |
| `JWT_EXPIRES_IN` | Access token lifetime | `15m` |
| `RATE_LIMIT_MAX` / `AUTH_RATE_LIMIT_MAX` | Service rate limit (15m window) / auth endpoint limit (15m window) | `300` / `20` |
| `HTTP_KEEP_ALIVE_TIMEOUT_MS` / `HTTP_HEADERS_TIMEOUT_MS` | Node HTTP server keep-alive & header timeouts (ms) | `65000` / `66000` |
| `ENABLE_SERVICE_COMPRESSION` | Enable compression on downstream services (gateway compresses at edge) | `false` |
| `MAIL_HOST` / `MAIL_USER` / `MAIL_PASS` / `MAIL_SECURE` / `MAIL_REQUIRE_TLS` | SMTP settings for email | — |
| `UPLOAD_PATH` | Static uploads directory (`auth-service` & `admin-service` only) | `uploads` |
| `PUBLIC_BASE_URL` | Public base URL for uploaded media links (falls back to relative paths) | — |
| `INTERNAL_SERVICE_KEY` | Shared key for internal service-to-service calls (required, non-placeholder) | — |
| `ALLOW_CUSTOMER_MANUAL_PURCHASES` | Allow customer `POST /api/v1/purchases` in production (`loyalty-service`) | `false` (prod) |
| `ALLOW_PROD_SEED` | Explicit override to allow demo user seeding in production | `false` |

### Gateway-specific variables

| Variable | Description | Default |
| --- | --- | --- |
| `AUTH_SERVICE_URL` | Auth service URL | `http://127.0.0.1:8001` |
| `PRODUCT_SERVICE_URL` | Product service URL | `http://127.0.0.1:8002` |
| `LOYALTY_SERVICE_URL` | Loyalty service URL | `http://127.0.0.1:8003` |
| `ADMIN_SERVICE_URL` | Admin service URL | `http://127.0.0.1:8004` |
| `JWT_PUBLIC_KEY` / `JWT_PRIVATE_KEY` / `SECRET_KEY` | JWT verification/signing key | — |
| `JWT_ALGORITHM` | JWT algorithm (`HS256`/`RS256`/`ES256`) | `HS256` (or `RS256` if public key set) |
| `TRUST_PROXY` | Express `trust proxy` setting (`true` or hop count) | `false` |
| `GATEWAY_RATE_LIMIT_MAX` / `AUTH_RATE_LIMIT_MAX` | Gateway 1m limit / auth route 15m limit | `120` / `20` |
| `DOWNSTREAM_TIMEOUT_MS` | Downstream request deadline budget (ms) | `5000` |
| `DOWNSTREAM_READ_RETRIES` | Retries for idempotent reads (with jittered backoff) | `1` |
| `DOWNSTREAM_CIRCUIT_FAILURES` | Failures before circuit opens | `3` |
| `DOWNSTREAM_CIRCUIT_OPEN_MS` | Circuit-open duration | `30000` |
| `MAX_PROXY_RESPONSE_BYTES` | Maximum streamed downstream response size (bytes) | `10485760` |

> In production, `JWT_ALGORITHM=RS256` or `ES256` (with `JWT_PUBLIC_KEY` on gateway/downstream services and `JWT_PRIVATE_KEY` on `auth-service`) and explicit `DB_USER` / `DB_PASS` credentials are enforced at startup.

## API Gateway

The gateway exposes the public `/api/v1` routes and proxies them to the right service:

| Gateway route | Target service |
| --- | --- |
| `/api/v1/register`, `/api/v1/login`, `/api/v1/logout`, `/api/v1/forgot-password`, `/api/v1/reset-password`, `/api/v1/user`, `/api/v1/access`, `/api/v1/module`, `/api/v1/role-modules`, `/api/v1/user-permissions` | `auth-service` |
| `/api/v1/products`, `/api/v1/category` | `product-service` |
| `/api/v1/purchases`, `/api/v1/rewards`, `/api/v1/redemptions`, `/api/v1/dashboard` | `loyalty-service` |
| `/api/v1/cms`, `/api/v1/editor` | `admin-service` |

Public (unauthenticated) paths: `/api/v1/register`, `/api/v1/login`, `/api/v1/forgot-password`, and `PUT`/`POST /api/v1/reset-password` (or `/api/v1/reset-password/:token`).

The gateway also provides health endpoints:

```text
GET /health   -> { status: "ok", ... }
GET /ready    -> { status: "ready", ... }
```

### Gateway & Service behavior

- **JWT verification & trust boundary** — protected routes require a `Bearer` token; the gateway validates it and forwards `X-User-Id`, `X-User-Role`, and `X-User-Permissions` to downstream services. Downstream `isAuthenticated` re-verifies the token, confirms `X-User-Id` and `X-User-Role` match the token claims, and derives `req.user` strictly from the verified token.
- **Role-based access & self-registration** — `POST /api/v1/register` always creates customer accounts (`role: "user"`). Customers can browse active products (`GET /api/v1/products`), active categories (`GET /api/v1/category/*`), active CMS pages (`GET /api/v1/cms/*`), active rewards (`GET /api/v1/rewards`), purchases, redemptions, and their loyalty dashboard (`GET /api/v1/dashboard`, including `pointsByItemType` and `redemptionsByType` summaries). Administrative mutations require `admin` or `super_admin`, while managing `super_admin` accounts or `super_admin` role-modules requires `super_admin`.
- **Idempotency & snapshots** — `POST /api/v1/purchases` requires a valid `Idempotency-Key` header, rejects payload mismatches on reused keys (`409`, including concurrent races), uses integer-cent arithmetic, and snapshots product name, SKU, item type (`itemType`), price, and points.
- **Streaming, compression & uploads** — the gateway compresses edge responses, streams downstream responses (guarded by `MAX_PROXY_RESPONSE_BYTES`), and streams non-JSON request bodies (such as `multipart/form-data`) directly to downstream services. Uploaded images in `auth-service` and `admin-service` undergo magic-byte validation (`verifyUploadedImage`) and are served with `X-Content-Type-Options: nosniff` and `Content-Security-Policy: default-src 'none'`.
- **Path & error protection** — the gateway blocks path-traversal sequences (`..`, encoded slashes/dots) and `/internal/` routes, applies `Cache-Control: no-store` on `/api` routes, and handles CORS/JSON/payload errors with structured JSON responses including `X-Request-Id`.
- **Rate limiting** — gateway limits to `120` req/min globally and `20` req/15m on auth routes by default; downstream services default to `300` req/15m (`20` req/15m on `auth-service` auth routes).
- **Circuit breaker, timeouts & graceful shutdown** — opens after repeated downstream failures (`503`), enforces deadline-bounded jittered read retries (`504`/`502`), sets `keepAliveTimeout` (`65s`), and drains HTTP + Sequelize connections on `SIGTERM`/`SIGINT`.
- **Readiness checks** — downstream `/ready` endpoints verify PostgreSQL connectivity (`503` when unreachable).
- **Security & logging** — Helmet, `CLIENT_ORIGIN`-restricted CORS, CMS HTML sanitization, Pino redaction of auth headers/secrets, query-string & reset-token redaction in HTTP logs, and `1MB` body limits.
- **Email branding & safety** — `auth-service` preloads NACK-branded Handlebars templates with inline `logo.png` CID attachments and strips CR/LF characters from email subjects.

If an endpoint returns `Downstream service temporarily unavailable`, the gateway circuit breaker is open for that target service. Confirm the downstream service health endpoint returns `200`, then wait `DOWNSTREAM_CIRCUIT_OPEN_MS` (default `30000`) or restart the gateway to clear the in-memory circuit state.

If an endpoint returns `Not authorized, token failed`, log in again and send `Authorization: Bearer <token>`. After changing shared JWT code or JWT secrets, restart all running services that verify tokens (`auth-service`, `product-service`, `loyalty-service`, and `admin-service`) so they load the updated shared package/environment.

## Databases

Each service must connect **only** to its own database:

- `auth-service` → `auth_db`
- `product-service` → `product_db`
- `loyalty-service` → `loyalty_db`
- `admin-service` → `admin_db`

Rules:

- No cross-service direct database access.
- No cross-database foreign key joins.
- Use UUIDs for public IDs and cross-service references (e.g., `user_uuid`, `product_uuid`).
- Loyalty stores purchase snapshots (product name, SKU, item type, price, points) so product changes don't alter purchase history.

Exception: local demo seeders may read from sibling service databases to resolve existing UUIDs for seed data only. Runtime application code should still communicate through service APIs, not cross-database queries.

## Testing & Linting

Run from the repository root:

```bash
npm run lint    # Lint workspaces (domain services, gateway, and shared package)
npm test        # Run all unit, integration, middleware, and contract tests across workspaces
```

Or run service-specific commands inside each service folder:

```bash
cd apps/loyalty-service
npm test
npm run lint
```

## Docker

A single consolidated Docker Compose setup under `../infra/docker/` (`../infra/docker/docker-compose.yml` + `../infra/docker/.env.docker.example`, auto-loading `../infra/docker/.env` if present) builds and runs both the backend (`Dockerfile`, `node:22-alpine`) and frontend (`../frontend/Dockerfile`):

```bash
# Full stack (frontend + API gateway + 4 domain services + Postgres + migrations)
docker compose -f ../infra/docker/docker-compose.yml up --build

# Backend stack only (starts api-gateway + domain services + Postgres + migrations)
docker compose -f ../infra/docker/docker-compose.yml up --build api-gateway

# Optional: seed demo data in dependency order
docker compose -f ../infra/docker/docker-compose.yml --profile seed run --rm db-seed
```

The Compose setup runs `postgres:16-alpine`, executes Sequelize database creation & migrations (`db-migrate`), starts internal domain services (`auth-service`, `product-service`, `loyalty-service`, `admin-service`) with `/ready` healthchecks and persistent volumes (`postgres_data`, `auth_uploads`, `admin_uploads`), exposes `api-gateway` on port `8000`, and serves the Nginx-backed React frontend on port `3060`.

## Kubernetes

The `infra/k8s/` folder is reserved for future Kubernetes manifests and deployment templates (one deployment per service, shared ingress, and service discovery). See `infra/k8s/README.md`.

## Documentation

- `docs/architecture.md` — developer onboarding guide covering service boundaries, request lifecycle, JWT/RBAC, and data flows.
- `docs/microservices-migration-guide.md` — architecture plan and migration strategy.
- `docs/loyalty-program.md` — loyalty program domain details.
- `docs/testing-and-operations.md` — testing and operating the services.

## Postman Collection

Import `postman_collection.json` from the repository root for example API requests. The collection uses the public API Gateway endpoints only — set `base_url` to the gateway host/port (default `http://localhost:8000`), not individual service URLs.

## Notes

- The root repo is a workspace container and monorepo entry point.
- The gateway is the public façade; keep client-facing `/api/v1` routes stable.
- During migration, run service-specific commands inside each service folder for backwards compatibility.
