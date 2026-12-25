# Backend Architecture Guide

This document explains how the **Customer Loyalty Program** backend is structured and how requests, authentication, data ownership, and inter-service calls work across the monorepo.

---

## 1. High-Level Architecture

The backend follows a **gateway-first, database-per-service microservices architecture** inside an npm-workspaces monorepo:

- **`api-gateway`** is the single public entry point (`http://localhost:8000`). It owns routing, edge security, CORS, rate limiting, edge compression, JWT verification, circuit breaking, and response streaming.
- **Four domain services** (`auth-service`, `product-service`, `loyalty-service`, `admin-service`) own their business logic, validation rules, migrations, seeders, and PostgreSQL databases.
- **`@loyalty/shared`** (`packages/shared`) provides common Express app/server bootstrapping, middleware factories, JWT utilities, pagination, error handling, and structured logging.
- **Database isolation:** Each service connects **only** to its own PostgreSQL database. Cross-service entity references are stored as UUIDs (`user_uuid`, `product_uuid`) rather than cross-database foreign keys.

```mermaid
flowchart TB
  Client["Client (Web / Mobile / Postman)"] -->|"HTTP :8000"| Gateway["api-gateway (No DB)"]

  Gateway -->|"/api/v1/register, /login, /user, /access, /module, ..."| Auth["auth-service (:8001)"]
  Gateway -->|"/api/v1/products, /category"| Product["product-service (:8002)"]
  Gateway -->|"/api/v1/purchases, /rewards, /redemptions, /dashboard"| Loyalty["loyalty-service (:8003)"]
  Gateway -->|"/api/v1/cms, /editor"| Admin["admin-service (:8004)"]

  Loyalty -->|"GET /internal/products/:uuid/purchase-details (X-Internal-Service-Key)"| Product

  Auth --> AuthDB[("auth_db")]
  Product --> ProductDB[("product_db")]
  Loyalty --> LoyaltyDB[("loyalty_db")]
  Admin --> AdminDB[("admin_db")]
```

---

## 2. Monorepo Structure

```text
backend/
  package.json                     # Workspace root scripts (dev, start, test, lint, db:*)
  postman_collection.json          # Gateway API collection
  scripts/
    run-services.mjs               # Runs all 5 services concurrently (dev / start)
  packages/
    shared/                        # @loyalty/shared
      src/
        index.js                   # Public exports
        bootstrap/
          createServiceApp.js      # Standard Express app assembly
          startService.js          # DB auth, HTTP keep-alive & graceful shutdown
        config/
          env.js
        middlewares/               # Individual middleware & factory files
          apiCacheHeaders.js
          asyncHandler.js
          authorizeRoles.js
          compression.js
          cors.js
          errorHandler.js
          i18n.js
          isAuthenticated.js
          limiter.js
          requestId.js
          requestLogger.js
          validateRequest.js
          verifyUploadedImage.js
        repositories/
          baseRepository.js
        utils/
          baseService.js
          logger.js                # Pino logger with sensitive-field redaction
          pagination.js            # Safe sorting & pagination bounds
          response.js              # sendResponse / sendListResponse / handleError
          timezone.js
          token.js                 # signToken / verifyToken + LRU cache
  apps/
    api-gateway/
      app.js                       # Gateway pipeline & route table
      index.js                     # Listener + graceful shutdown
      src/
        proxy/
          proxy.js                 # Streaming HTTP proxy + deadline retries
          circuitBreaker.js        # Per-service circuit breaker
        middlewares/
          identity.js              # Gateway JWT enforcement
          pathGuard.js             # Request ID + path traversal protection
          errorHandler.js          # JSON gateway error handler
    auth-service/                  # Users, JWT issuance, RBAC, email
    product-service/               # Categories, products, internal product contract
    loyalty-service/               # Purchases, rewards, redemptions, dashboard
    admin-service/                 # CMS pages, editor image uploads
  Dockerfile                       # Shared multi-stage backend workspace image
  infra/
    k8s/                           # Reserved for Kubernetes manifests
  docs/                            # Architecture, loyalty domain & operations docs
# Full-stack Docker Compose lives at the repository root in ../infra/docker/docker-compose.yml
```

---

## 3. Service Boundaries & Ownership

| Service | Default Port | Database | Public Route Prefixes (`/api/v1`) | Internal Endpoints |
| --- | --- | --- | --- | --- |
| `api-gateway` | `8000` | — | Proxies all `/api/v1/*` routes | — |
| `auth-service` | `8001` | `auth_db` | `/register`, `/login`, `/logout`, `/forgot-password`, `/reset-password`, `/user`, `/access`, `/module`, `/role-modules`, `/user-permissions` | — (JWT issuer) |
| `product-service` | `8002` | `product_db` | `/products`, `/category` | `GET /internal/products/:uuid/purchase-details` |
| `loyalty-service` | `8003` | `loyalty_db` | `/purchases`, `/rewards`, `/redemptions`, `/dashboard` | Calls `product-service` |
| `admin-service` | `8004` | `admin_db` | `/cms`, `/editor` | — |

### Standard Domain Service Layering

Every domain service follows the same layered layout under `apps/<service>/src/`:

```text
routes -> middlewares -> controllers -> services -> repositories / models -> PostgreSQL
```

- **`routes/`**: Defines endpoints and attaches `isAuthenticated`, `authorizeRoles`, `verifyUploadedImage`, and `validateRequest`.
- **`validations/`**: Zod schemas registered in `validations/index.js`.
- **`controllers/`**: Thin HTTP adapters extracting `req.validated`, `req.user`, and `req.params`, returning responses via `sendResponse` / `handleError`.
- **`services/`**: Business rules, transaction boundaries, and cross-service HTTP calls.
- **`repositories/` & `models/`**: Sequelize models, associations, scopes, and DB queries.

---

## 4. Request Lifecycle

### Public Request Flow (via `api-gateway`)

1. **Edge security & context (`apps/api-gateway/app.js`):**
   - `helmet()`, `compression()`, `cors()`, global rate limit (`120` req/min), and strict auth rate limit (`20` req/15m on `/login`, `/register`, `/forgot-password`, `/reset-password`).
   - `requestContextMiddleware` assigns/forwards `X-Request-Id`.
   - `apiCacheHeaders` sets `Cache-Control: no-store` on `/api/*`.
   - `pathGuardMiddleware` rejects dot-segment traversal (`..`, `%2e`, `%2f`, `//`) and blocks `/internal/` paths from external callers.
2. **Gateway authentication (`identityMiddleware`):**
   - Allows `OPTIONS`, `/api/v1/register`, `/api/v1/login`, `/api/v1/forgot-password`, and `PUT`/`POST /api/v1/reset-password` (or `/:token`).
   - Verifies `Authorization: Bearer <token>` locally using `verifyToken` (`@loyalty/shared`) and attaches `req.identity`.
3. **Proxying (`createProxy`):**
   - Checks `circuitBreaker.isOpen(service)` (returns `503` if open).
   - Forwards `X-Request-Id`, `Authorization`, `Content-Type`, `Idempotency-Key`, and identity headers (`X-User-Id`, `X-User-Role`, `X-User-Permissions`).
   - Executes read retries (`GET`/`HEAD`/`OPTIONS`) with jittered backoff within `DOWNSTREAM_TIMEOUT_MS` (`5000ms` default).
   - Streams non-JSON request bodies (e.g., `multipart/form-data` uploads) and streams upstream response bodies back to the client capped at `MAX_PROXY_RESPONSE_BYTES` (`10 MB` default).
4. **Downstream service pipeline (`createServiceApp`):**
   - Runs `requestId`, `helmet`, `cors`, `compression` (disabled internally by default since the gateway compresses at the edge), `cookieParser`, `requestLogger`, JSON/URL-encoded parsers (`1MB` limit), `i18n`, `limiter` (`300` req/15m), `/health`, `/ready` (checks `sequelize.authenticate()`), `/api/v1`, `/api/v2`, optional `/internal` or hardened `/uploads`, 404 handler, and `errorHandler`.

---

## 5. Authentication & Authorization Model

### JWT Lifecycle
- **Single issuer:** Only `auth-service` issues access tokens via `signToken()` (`@loyalty/shared`), setting `iss: "auth-service"` and `aud: "clp-api"`.
- **Algorithms & keys:**
  - **Production (`NODE_ENV=production`):** Requires `JWT_ALGORITHM=RS256` or `ES256`. `auth-service` signs with `JWT_PRIVATE_KEY`; `api-gateway` and downstream services verify strictly with `JWT_PUBLIC_KEY`.
  - **Development/Test:** Supports `HS256` with separate `SECRET_KEY` (customer) and `ADMIN_SECRET_KEY` (`admin`/`super_admin`), enforcing role-key binding so a customer key cannot sign admin tokens.
- **Verification cache:** `verifyToken` caches verified asymmetric token payloads in a bounded in-memory LRU cache (`1,000` entries, max `30s` TTL capped by `exp`) to avoid repeating RSA/ECDSA verification on burst requests.

### Defense-in-Depth Trust Boundary
Downstream services **do not** blindly trust `X-User-Role` or `X-User-Id` headers:
- `createIsAuthenticated` in [isAuthenticated.js](file:///d:/Projects/customer-loyalty-program/backend/packages/shared/src/middlewares/isAuthenticated.js) re-verifies the `Bearer` JWT, verifies that any `X-User-Id` / `X-User-Role` headers match the token's `sub` and `role`, and populates `req.user` strictly from `decoded`.

### RBAC & Privilege Boundaries
- **Roles:** `user`, `admin`, `super_admin`.
- Public `POST /api/v1/register` always assigns `role: "user"`.
- `authorizeRoles(...)` guards route access by role.
- `super_admin` accounts and `super_admin` entries in `/role-modules/toggle` can only be created or modified by another `super_admin`.
- `userPermission.service.js` fails closed when computing module access and sidebar visibility.

---

## 6. Key Cross-Service & Transaction Flows

### Purchase Flow (Synchronous REST + Idempotency + Snapshot)

```mermaid
sequenceDiagram
  autonumber
  actor Customer
  participant GW as api-gateway
  participant Loyalty as loyalty-service
  participant Product as product-service
  participant LDB as loyalty_db
  participant PDB as product_db

  Customer->>GW: POST /api/v1/purchases (Bearer JWT, Idempotency-Key)
  GW->>GW: Verify JWT, set X-User-Id & X-User-Role
  GW->>Loyalty: Proxy POST /api/v1/purchases
  Loyalty->>LDB: Check idempotency_keys (user_uuid, key)
  alt Key already exists
    Loyalty-->>Customer: Return existing purchase (or 409 on payload mismatch)
  else New key
    Loyalty->>Product: GET /internal/products/:uuid/purchase-details (X-Internal-Service-Key)
    Product->>PDB: Query active product + category
    Product-->>Loyalty: 200 Product details
    Loyalty->>LDB: Tx: insert purchase snapshot + idempotency_keys
    Loyalty-->>GW: 201 Created
    GW-->>Customer: 201 Created
  end
```

- **Why snapshots?** `loyalty_db.purchases` stores `product_name`, `product_sku`, `item_type`, `unit_price`, `total_amount` (computed via integer-cent arithmetic), and `points_earned` at purchase time so later catalog edits never alter purchase history.
- **Internal endpoint auth:** `product-service` requires a non-placeholder `INTERNAL_SERVICE_KEY` in all environments, verified with SHA-256 constant-time comparison.

### Reward Redemption Flow (Local Transaction + Row & Advisory Locks)

Redemptions stay entirely inside `loyalty_db` to avoid distributed transactions:
1. `redemptionService.createRedemption` opens a Sequelize transaction.
2. Acquires a per-user 64-bit PostgreSQL advisory lock (`SELECT pg_advisory_xact_lock(hashtextextended(:userUuid, 0))`) to prevent concurrent double-spending of points.
3. Loads the active, in-stock, unexpired reward with `FOR UPDATE` (`transaction.LOCK.UPDATE`).
4. Computes `earned - used` points concurrently (`Promise.all([Purchase.sum(...), Redemption.sum(...)])`), creates the `redemptions` record, and decrements `reward.stock`.

---

## 7. Security, Performance & Operational Defaults

- **Input validation (`validateRequest.js`):** Validates `{ ...req.query, ...req.params }` on read methods and `{ ...req.body, ...req.params }` on mutations (preventing query-string credential injection).
- **Safe pagination (`pagination.js`):** Caps `limit` at `100`, `page` at `100,000`, and validates `sortedField` against strict identifier regex + per-entity allowlists.
- **File uploads:** Restricted to `auth-service` (avatars) and `admin-service` (editor images); checks anchored extensions, exact MIME types, and file header magic bytes (`verifyUploadedImage`) before serving with `nosniff` and `CSP: default-src 'none'`.
- **CMS sanitization:** Strips dangerous HTML tags (`<script>`, `<iframe>`, `<svg>`, etc.), inline `on*=` handlers, and `javascript:`/`data:text/html` URIs on write.
- **Database safety:** PostgreSQL connections configure `statement_timeout` (`15s`), `idle_in_transaction_session_timeout` (`30s`), and TLS (`DB_SSL=true` default in production).
- **Logging:** Pino redacts `authorization`, `cookie`, `x-internal-service-key`, `password`, `token`, `resetPasswordToken`, and SQL error details; Morgan strips query strings and redacts `/reset-password/:token`.
- **Graceful shutdown:** All HTTP servers set `keepAliveTimeout` (`65s`), `headersTimeout` (`66s`), and close HTTP listeners + Sequelize pools on `SIGTERM`/`SIGINT`.

---

## 8. Onboarding Checklist for Developers

1. **Install & configure environment:**
   - Run `npm install` inside `backend/`.
   - Copy each app's `.env.example` to `.env.local` (`api-gateway`, `auth-service`, `product-service`, `loyalty-service`, `admin-service`) and ensure `INTERNAL_SERVICE_KEY` matches between `product-service` and `loyalty-service`.
2. **Migrate & seed databases (PostgreSQL 14+ running locally):**
   - Run `npm run db:migrate` from `backend/`.
   - Seed in order so loyalty demo data resolves real UUIDs: `auth-service` -> `product-service` -> `loyalty-service` -> `admin-service` (or `npm run db:seed`).
3. **Run services & tests:**
   - Start all services: `npm run dev` (or individually: `npm run dev:gateway`, `npm run dev:auth`, etc.).
   - Run all test suites: `npm test`.
   - Import [postman_collection.json](file:///d:/Projects/customer-loyalty-program/backend/postman_collection.json) and point `base_url` to `http://localhost:8000`.
