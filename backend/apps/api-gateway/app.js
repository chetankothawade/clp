import express from "express";
import compression from "compression";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { createCorsOptions, createRateLimiter, logger } from "@loyalty/shared";

import { createCircuitBreaker } from "./src/proxy/circuitBreaker.js";
import { createProxy } from "./src/proxy/proxy.js";
import { assertGatewayJwtConfig, identityMiddleware } from "./src/middlewares/identity.js";
import { apiCacheHeaders, pathGuardMiddleware, requestContextMiddleware } from "./src/middlewares/pathGuard.js";
import { createGatewayErrorHandler } from "./src/middlewares/errorHandler.js";

const parseIntWithDefault = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

assertGatewayJwtConfig();

const app = express();
const trustProxy = process.env.TRUST_PROXY;
if (trustProxy === "true") app.set("trust proxy", 1);
else if (trustProxy && !Number.isNaN(Number(trustProxy))) app.set("trust proxy", Number(trustProxy));

const services = {
  auth: process.env.AUTH_SERVICE_URL || "http://127.0.0.1:8001",
  product: process.env.PRODUCT_SERVICE_URL || "http://127.0.0.1:8002",
  loyalty: process.env.LOYALTY_SERVICE_URL || "http://127.0.0.1:8003",
  admin: process.env.ADMIN_SERVICE_URL || "http://127.0.0.1:8004",
};

const SERVICE_ROUTES = [
  {
    service: "auth",
    paths: ["/api/v1/register", "/api/v1/login", "/api/v1/logout", "/api/v1/forgot-password", "/api/v1/reset-password", "/api/v1/user", "/api/v1/access", "/api/v1/module", "/api/v1/role-modules", "/api/v1/user-permissions"],
  },
  { service: "product", paths: ["/api/v1/products", "/api/v1/category"] },
  { service: "loyalty", paths: ["/api/v1/purchases", "/api/v1/rewards", "/api/v1/redemptions", "/api/v1/dashboard"] },
  { service: "admin", paths: ["/api/v1/cms", "/api/v1/editor"] },
];

const circuitBreaker = createCircuitBreaker({
  failureThreshold: Math.max(1, parseIntWithDefault(process.env.DOWNSTREAM_CIRCUIT_FAILURES, 3)),
  openMs: Math.max(1000, parseIntWithDefault(process.env.DOWNSTREAM_CIRCUIT_OPEN_MS, 30_000)),
});

const proxy = createProxy({
  services,
  timeoutMs: parseIntWithDefault(process.env.DOWNSTREAM_TIMEOUT_MS, 5000),
  readRetryCount: Math.max(0, parseIntWithDefault(process.env.DOWNSTREAM_READ_RETRIES, 1)),
  maxResponseBytes: Math.max(1024, parseIntWithDefault(process.env.MAX_PROXY_RESPONSE_BYTES, 10 * 1024 * 1024)),
  circuitBreaker,
  logger,
});

const jsonParser = express.json({ limit: "1mb" });
const authRateLimiter = createRateLimiter(rateLimit, {
  windowMs: 15 * 60_000,
  max: parseIntWithDefault(process.env.AUTH_RATE_LIMIT_MAX, 20),
  message: { success: false, message: "Too many authentication attempts, please try again later." },
});

app.use(helmet());
app.use(compression());
app.use(cors(createCorsOptions({ allowMissingOriginInDev: true })));
app.use(createRateLimiter(rateLimit, { windowMs: 60_000, max: parseIntWithDefault(process.env.GATEWAY_RATE_LIMIT_MAX, 120) }));
app.use(requestContextMiddleware);
app.use("/api", apiCacheHeaders);
app.use(pathGuardMiddleware);
app.use((req, res, next) => ((req.get("content-type") || "").toLowerCase().includes("application/json") ? jsonParser(req, res, next) : next()));

app.get("/health", (req, res) => res.json({ status: "ok", requestId: req.requestId }));
app.get("/ready", (req, res) => res.json({ status: "ready", requestId: req.requestId }));
app.use(["/api/v1/login", "/api/v1/register", "/api/v1/forgot-password", "/api/v1/reset-password"], authRateLimiter);
app.use("/api/v1", identityMiddleware);

for (const { service, paths } of SERVICE_ROUTES) {
  app.use(paths, proxy(service));
}

app.use((req, res) => res.status(404).json({ success: false, message: "Route not found", requestId: req.requestId }));
app.use(createGatewayErrorHandler(logger));

export default app;
