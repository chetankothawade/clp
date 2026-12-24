# Customer Loyalty Program — Frontend

React + Vite frontend for the **Customer Loyalty Program** platform.

## Stack

- React 19
- Vite 7
- React Router 7
- Redux Toolkit
- Axios
- React Bootstrap + Bootstrap 5
- React Hook Form
- CKEditor 5

## Requirements

- Node.js 20+
- npm 9+
- Backend `api-gateway` and downstream microservices running locally (see `../backend/README.md`)

## Environment

Configure `.env.development` / `.env.production` from `.env.example`:

```bash
VITE_API_BASE_URL=http://localhost:8000/api/v1/
VITE_ENV_NAME=development
VITE_SITE_NAME=Customer Loyalty Program
```

## Scripts

```bash
npm install
npm run dev      # Starts Vite dev server on http://localhost:3060
npm run lint     # Runs ESLint
npm test         # Runs unit tests (node --test)
npm run build    # Builds production bundle into dist/
```
