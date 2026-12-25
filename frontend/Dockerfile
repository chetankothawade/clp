# syntax=docker/dockerfile:1

FROM node:22-alpine AS builder
WORKDIR /app

ARG VITE_API_BASE_URL=/api/v1/
ARG VITE_ENV_NAME=production
ARG VITE_SITE_NAME="Customer Loyalty Program"

ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ENV VITE_ENV_NAME=${VITE_ENV_NAME}
ENV VITE_SITE_NAME=${VITE_SITE_NAME}

COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts

COPY . .
RUN npm run build

FROM nginx:1.27-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O - http://127.0.0.1/healthz >/dev/null || exit 1
