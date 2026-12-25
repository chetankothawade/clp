# syntax=docker/dockerfile:1

FROM node:22-alpine AS base
WORKDIR /app

FROM base AS deps-prod
COPY package.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api-gateway/package.json ./apps/api-gateway/
COPY apps/auth-service/package.json ./apps/auth-service/
COPY apps/product-service/package.json ./apps/product-service/
COPY apps/loyalty-service/package.json ./apps/loyalty-service/
COPY apps/admin-service/package.json ./apps/admin-service/
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

FROM base AS deps-full
COPY package.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api-gateway/package.json ./apps/api-gateway/
COPY apps/auth-service/package.json ./apps/auth-service/
COPY apps/product-service/package.json ./apps/product-service/
COPY apps/loyalty-service/package.json ./apps/loyalty-service/
COPY apps/admin-service/package.json ./apps/admin-service/
RUN npm ci --ignore-scripts && npm cache clean --force

# Used for running Sequelize migrations and seeders (requires sequelize-cli from devDependencies).
FROM deps-full AS migrator
COPY packages ./packages
COPY apps ./apps
COPY locales ./locales
COPY scripts ./scripts
USER node
CMD ["npm", "run", "db:migrate"]

# Lean production runtime image shared across api-gateway and domain microservices.
FROM base AS runtime
ARG APP_WORKSPACE=apps/api-gateway
ENV APP_WORKSPACE=${APP_WORKSPACE}
ENV NODE_ENV=production

COPY --from=deps-prod --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node package.json package-lock.json ./
COPY --chown=node:node packages ./packages
COPY --chown=node:node apps ./apps
COPY --chown=node:node locales ./locales
COPY --chown=node:node scripts ./scripts

RUN mkdir -p \
  /app/apps/auth-service/uploads/images \
  /app/apps/admin-service/uploads/editor \
  && chown -R node:node /app/apps/auth-service/uploads /app/apps/admin-service/uploads

USER node

CMD ["sh", "-c", "exec npm --workspace ${APP_WORKSPACE} run start"]
