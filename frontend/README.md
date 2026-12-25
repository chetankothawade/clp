# Customer Loyalty Program — Frontend

React + Vite single-page application for the **NACK Customer Loyalty Program**, featuring separate portals for **End-User Loyalty Members** (`baseURL/`) and **Administrators** (`baseURL/admin`) backed by the microservices API Gateway.

## Tech Stack

| Category | Technology |
| --- | --- |
| Framework & Build | React 19 (`^19.3.1`), Vite 8 (`^8.4.6`) |
| Routing | React Router 7 (`^7.18.8`) with lazy-loaded route code splitting |
| State Management | Redux Toolkit (`^2.17.0`), React Redux (`^9.3.2`) |
| HTTP & Auth | Axios (`^1.23.0`) with portal-aware JWT interceptors |
| Forms & Validation | React Hook Form (`^7.94.0`) |
| UI & Styling | React Bootstrap (`^2.10.10`), Bootstrap (`^5.3.9`), NACK Brand CSS (`nack-theme.css`), Framer Motion (`^15.0.3`) |
| Rich Text Editor | CKEditor 5 Classic (`^44.3.0`, GPL license mode with custom upload adapter) |
| Utilities & Alerts | i18next (`^27.2.16`), React Hot Toast (`^2.6.1`), SweetAlert2 (`^11.26.29`), React Paginate (`^8.3.0`), Flatpickr (`^4.6.13`) |
| Code Quality & Tests | ESLint (`^10.17.0`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`), `node:test` |

## Prerequisites

- **Node.js** 20+ and **npm** 9+
- Running backend API Gateway (`http://localhost:8000`) and microservices (`auth-service`, `product-service`, `loyalty-service`, `admin-service`) — see [Backend README](../backend/README.md)

## Quick Start

1. Install dependencies:

```bash
cd frontend
npm install
```

2. Configure environment variables (`.env.development` / `.env.production`, based on `.env.example`):

```env
VITE_API_BASE_URL=/api/v1/
VITE_ENV_NAME=development
VITE_SITE_NAME=Customer Loyalty Program
```

> In local development, [vite.config.js](./vite.config.js) serves the app on **`http://localhost:3060`** and proxies `/api` and `/uploads` requests to `http://localhost:8000`. If deploying frontend and API on separate origins without a reverse proxy, set `VITE_API_BASE_URL=http://localhost:8000/api/v1/` (and ensure `CLIENT_ORIGIN` on the backend allows the frontend origin).

3. Run the development server:

```bash
npm run dev
```

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Vite development server on port `3060` |
| `npm run lint` | Runs ESLint (`eslint .`) across all source files |
| `npm test` | Runs frontend utility tests (`node --test tests/*.test.mjs`) |
| `npm run build` | Builds the production bundle into `dist/` |
| `npm run preview` | Previews the built `dist/` bundle locally |

## Project Structure

```text
frontend/
  public/
    assets/images/         # Static logos, error illustrations, default avatar
  src/
    components/            # Shared UI (PageHeader, ActionIconButton, StatusBadge, SearchInput, Pagination), guards (PrivateRoute, PublicRoute, ProtectedRoute), FormField, CustomEditor, Skeleton
    hooks/                 # Custom hooks (useAccess, usePageTitle, useTableQueryState)
    i18n/                  # i18next setup and English translation strings (locales/en/common.json)
    pages/
      admin/
        auth/              # Shared AuthLayout, Login, Register, ForgotPassword, ResetPassword, RegisterSuccess
        categories/        # Category & subcategory management
        cms/               # CMS page management with CKEditor & HTML preview sanitization
        components/        # LayoutWrapper, LayoutShell, Header, Sidebar, Footer, RightSidebar
        dashboard/         # Admin overview dashboard
        modules/           # Navigation modules & RBAC permission matrices
        products/          # Product catalog management
        rewards/           # Reward catalog management
        users/             # User management & self-profile form
      common/
        errors/            # 403, 404, 500 error pages
      user/                # Customer Dashboard, Purchases & Points, Rewards Catalog, My Redemptions, Program Guides
    redux/                 # Store, authSlice (portal-isolated tokens), accessSlice, modulesSlice, authHelpers
    routes/                # AuthRoutes, AdminRoutes, UserRoutes
    services/              # Axios API service modules (auth, user, module, permission, category, cms, product, reward, purchase, redemption, dashboard)
    styles/                # Centralized NACK Brand Palette CSS tokens (nack-theme.css)
    utils/                 # API response/error normalizers, date formatter (`DD/MM/YYYY HH:mm:ss` in date.js), permissions, portal detection, Axios interceptors, JWT validation (token.js), sanitization (sanitize.js)
  tests/                   # Node unit tests (frontend-utils.test.mjs, security.test.mjs)
  Dockerfile               # Multi-stage Vite build -> nginx:1.27-alpine runtime
  .dockerignore            # Excludes node_modules, dist, local .env files
  nginx.conf               # SPA routing, security headers, and /api + /uploads reverse proxy
```

## Portal Architecture & Features

### 1. Portal & Session Isolation
Authentication state in [authSlice.jsx](./src/redux/authSlice.jsx), [portal.js](./src/utils/portal.js), [token.js](./src/utils/token.js), and [setupAxiosInterceptors.jsx](./src/utils/setupAxiosInterceptors.jsx) isolates Admin and End-User sessions in separate storage keys (`admin_auth_token` / `admin_role` vs `customer_auth_token` / `customer_role`), validates JWT expiry on boot/request, syncs logouts across tabs, and restricts Bearer tokens to same-origin/API requests.

### 2. Auth Flows (`AuthRoutes`)
- **Customer Portal**: `/login`, `/register` (supports optional `phone`, inline Loyalty Program Terms modal, `409` conflict handling), `/register-success`, `/forgot-password`, `/reset-password`, and `/reset-password/:token`.
- **Admin Console**: `/admin/login` (enforces `admin` / `super_admin` roles), `/admin/forgot-password`, `/admin/reset-password`, `/admin/reset-password/:token` (public self-registration is restricted on `/admin/register`).

### 3. End-User Customer Portal (`baseURL/`)
- **Loyalty Dashboard (`/dashboard`)**: KPI summary (`Available Points`, `Total Purchases`, `Rewards Redeemed`, `Available Rewards`), recent purchases & redemptions, plus `Points Earned by Category` and `Redemption Summary by Reward Type`.
- **Purchases & Points (`/purchases`)**: Manual purchase recording against active catalog products (`POST /api/v1/purchases`) with automatic `Idempotency-Key` header handling, live total/points preview, sortable/paginated history, and receipt details modal.
- **Rewards Catalog (`/rewards`)**: Searchable reward cards showing points required, stock, expiry, affordability state, and one-click redemption (`POST /api/v1/redemptions`).
- **Redemption History (`/redemptions`)**: Sortable/paginated history of redeemed rewards and receipt details.
- **Program Info (`/guides`)**: Published active CMS pages rendered with client-side HTML sanitization (`sanitizeHtmlContent`).
- **Self-Profile (`/profile/:uuid`)**: Profile & password updates via `GET` / `PUT /api/v1/user/me`.

### 4. Admin Panel (`baseURL/admin`)
- **Admin Dashboard (`/admin/dashboard`)**: Summary metrics for Users, Modules, Products, Rewards, Recent Users, and Rewards Catalog Snapshot.
- **User & RBAC Management (`/admin/user/*`, `/admin/module/*`)**: Full CRUD for `user` and `admin` roles, self-profile via `/admin/user/profile/:uuid`, module/submodule hierarchy, and Super-Admin permission matrices (`/admin/module/permission`, `/admin/module/permission/role`).
- **Catalog, Rewards & CMS**: Full CRUD + status toggles for **Categories** (`/admin/categories/*`), **Products** (`/admin/products/*`), **Rewards** (`/admin/rewards/*`), and **CMS Pages** (`/admin/cms/*` with CKEditor 5 image upload via `/api/v1/editor/upload`).

## UI Components & Date Formatting

- **Shared React-Bootstrap UI**: Standardized `PageHeader`, `ActionIconButton`, `StatusBadge`, `SearchInput`, and `react-paginate`-backed `Pagination` components maintain consistent NACK styling and responsive behavior across tables and views.
- **Consistent Date Display**: List tables and customer views format timestamps in `D/M/Y H:I:S` (`DD/MM/YYYY HH:mm:ss`) via `formatDisplayDate` in [src/utils/date.js](./src/utils/date.js).

## Brand Theme (`nack-theme.css`)

Centralized CSS custom properties in [src/styles/nack-theme.css](./src/styles/nack-theme.css) apply the NACK palette across both portals (supporting light & dark header/layout modes):

- **Primary**: Navy Blue (`#0B1F4B`), Brand Blue (`#0A6EF0`), Orange (`#FF8A00`)
- **Secondary / Surfaces**: Light Blue (`#E8F3FF`), Light Orange (`#FFF4E6`), Border Gray (`#E0E4EA`), Background (`#F8FAFC`), White (`#FFFFFF`)
- **Status**: Success (`#16A34A`), Error (`#DC2626`), Warning (`#F59E0B`), Info (`#6366F1`)

## Security & Build Hardening

- **XSS & Upload Protection**: [sanitize.js](./src/utils/sanitize.js) strips executable tags (`<script>`, `<svg>`, `<math>`, `<iframe>`, form controls), obfuscated `javascript:`/`vbscript:`/`data:` URLs, protocol-relative (`//`) URLs, and adds `rel="noopener noreferrer"` on external `_blank` links. [CustomEditor.jsx](./src/components/CustomEditor.jsx) restricts uploads to raster images (`PNG`, `JPG`, `GIF`, `WEBP`, max 5 MB).
- **API & Request Safety**: Service modules encode all dynamic path parameters via `encodePathSegment`, and [http.jsx](./src/utils/http.jsx) enforces a 30-second request timeout.
- **Headers & Production Build**: [index.html](./index.html) sets `strict-origin-when-cross-origin` referrer policy to prevent reset-token leakage, while [vite.config.js](./vite.config.js) sets `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` dev/preview headers and disables production sourcemaps (`sourcemap: false`).

## Testing

Unit tests (`npm test`, **15 tests across 6 suites**) cover:
- [tests/frontend-utils.test.mjs](./tests/frontend-utils.test.mjs): API response normalization, pagination extraction, `422` validation mapping, RBAC permission resolution, portal routing helpers, and `DD/MM/YYYY HH:mm:ss` date formatting (`date.js`).
- [tests/security.test.mjs](./tests/security.test.mjs): JWT format & expiration checks (`token.js`), URL scheme allowlisting, path-segment encoding, and HTML fallback escaping (`sanitize.js`).

## Docker

A multi-stage [Dockerfile](./Dockerfile) (`node:22-alpine` build → `nginx:1.27-alpine`) and [nginx.conf](./nginx.conf) serve the production SPA bundle on port `80` (mapped to `3060` by default) and proxy `/api/` and `/uploads/` requests to the backend services. Start the full stack using the consolidated Compose file at `../infra/docker/docker-compose.yml` (which auto-loads `../infra/docker/.env` if created from `.env.docker.example`):

```bash
docker compose -f ../infra/docker/docker-compose.yml up --build
```
