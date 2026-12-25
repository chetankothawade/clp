# Customer Loyalty Portal

Full-stack **Customer Loyalty Program** (`NACK`) featuring separate **End-User** and **Admin** React portals backed by a Node.js microservices API Gateway and isolated PostgreSQL databases.

## Documentation

- **Frontend:** [Frontend README](./frontend/README.md) — React 19, Vite 8, React Bootstrap, Redux Toolkit, dual-portal routing, and NACK theme setup.
- **Backend:** [Backend README](./backend/README.md) — Node.js npm-workspaces microservices (`api-gateway`, `auth-service`, `product-service`, `loyalty-service`, `admin-service`), `@loyalty/shared`, migrations, and API routing.
- **Architecture:** [Backend Architecture Guide](./backend/docs/architecture.md) — Service boundaries, JWT trust model, and request flows.

## Repository Structure

```text
customer-loyalty-portal/
  backend/              # API Gateway, 4 domain microservices & @loyalty/shared
  frontend/             # React + Vite SPA (End-User & Admin portals) + Nginx config
  infra/
    docker/             # Consolidated Docker Compose stack & .env.docker.example
```

## Quick Start

### Option 1: Docker (Full Stack)

Run the entire stack (`frontend` on `:3060`, `api-gateway` on `:8000`, domain microservices, `postgres`, and database migrations):

```bash
# Optional: create local env file (auto-loaded by Compose if present)
cp infra/docker/.env.docker.example infra/docker/.env

docker compose -f infra/docker/docker-compose.yml up --build

# Optional: seed demo data in dependency order
docker compose -f infra/docker/docker-compose.yml --profile seed run --rm db-seed
```

### Option 2: Local Development (Without Docker)

1. **Backend** (see [Backend README](./backend/README.md) for `.env.local` & PostgreSQL setup):
   ```bash
   cd backend
   npm install
   npm run db:migrate
   npm run db:seed
   npm run dev
   ```
2. **Frontend** (runs on `http://localhost:3060` and proxies `/api` & `/uploads` to `:8000`, see [Frontend README](./frontend/README.md)):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Testing

- **Backend:** `cd backend && npm test`
- **Frontend:** `cd frontend && npm test`
