import crypto from "crypto";
import { Readable, Transform, pipeline } from "stream";
import { promisify } from "util";
import express from "express";
import compression from "compression";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import { logger } from "@loyalty/shared";

const pipeAsync = promisify(pipeline);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const parseIntWithDefault = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const PLACEHOLDER_SECRETS = new Set(["replace-me", "changeme", "change-me"]);
const normalizeKey = (value) => {
  if (!value || typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || PLACEHOLDER_SECRETS.has(trimmed.toLowerCase())) return null;
  return trimmed;
};

const app = express();
const trustProxySetting = process.env.TRUST_PROXY;
if (trustProxySetting === "true") {
  app.set("trust proxy", 1);
} else if (trustProxySetting && !Number.isNaN(Number(trustProxySetting))) {
  app.set("trust proxy", Number(trustProxySetting));
}

const timeoutMs = parseIntWithDefault(process.env.DOWNSTREAM_TIMEOUT_MS, 5000);
const readRetryCount = Math.max(0, parseIntWithDefault(process.env.DOWNSTREAM_READ_RETRIES, 1));
const circuitFailureThreshold = Math.max(1, parseIntWithDefault(process.env.DOWNSTREAM_CIRCUIT_FAILURES, 3));
const circuitOpenMs = Math.max(1000, parseIntWithDefault(process.env.DOWNSTREAM_CIRCUIT_OPEN_MS, 30_000));
const maxProxyResponseBytes = Math.max(1024, parseIntWithDefault(process.env.MAX_PROXY_RESPONSE_BYTES, 10 * 1024 * 1024));
const jwtAlgorithm = process.env.JWT_ALGORITHM || (normalizeKey(process.env.JWT_PUBLIC_KEY) ? "RS256" : "HS256");
const services = {
  auth: process.env.AUTH_SERVICE_URL || "http://127.0.0.1:8001",
  product: process.env.PRODUCT_SERVICE_URL || "http://127.0.0.1:8002",
  loyalty: process.env.LOYALTY_SERVICE_URL || "http://127.0.0.1:8003",
  admin: process.env.ADMIN_SERVICE_URL || "http://127.0.0.1:8004",
};
const publicPaths = new Set(["/api/v1/register", "/api/v1/login", "/api/v1/forgot-password"]);
const resetPasswordExactPattern = /^\/api\/v1\/reset-password(?:\/[^/]+)?$/;
const UNSAFE_PATH_PATTERN = /(?:^|\/)\.\.(?:\/|$)|\\|%2e|%2f|%5c|%00|\/\//i;

if (process.env.NODE_ENV === "production" && !["RS256", "ES256"].includes(jwtAlgorithm)) {
  throw new Error("Production gateway requires JWT_ALGORITHM=RS256 or ES256");
}

const allowedOrigins = (process.env.CLIENT_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const isLocalDevEnv = ["development", "test"].includes(process.env.NODE_ENV || "development");

const corsMiddleware = cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.length > 0) {
      return allowedOrigins.includes(origin) ? callback(null, true) : callback(new Error("Not allowed by CORS"));
    }
    if (isLocalDevEnv) {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
});

const logProxy = (entry) => logger.info({ component: "api-gateway", ...entry }, "Gateway proxy request");
const circuits = new Map();
const isReadMethod = (method) => ["GET", "HEAD", "OPTIONS"].includes(method);

function getCircuit(service) {
  if (!circuits.has(service)) circuits.set(service, { failures: 0, openedUntil: 0, halfOpenInFlight: false });
  return circuits.get(service);
}

function isCircuitOpen(service) {
  const circuit = getCircuit(service);
  if (circuit.openedUntil === 0) return false;
  if (Date.now() < circuit.openedUntil) return true;
  if (circuit.halfOpenInFlight) return true;
  circuit.halfOpenInFlight = true;
  return false;
}

function recordCircuitResult(service, ok) {
  const circuit = getCircuit(service);
  circuit.halfOpenInFlight = false;
  if (ok) {
    circuit.failures = 0;
    circuit.openedUntil = 0;
    return;
  }
  circuit.failures += 1;
  if (circuit.failures >= circuitFailureThreshold) circuit.openedUntil = Date.now() + circuitOpenMs;
}

app.use(helmet());
app.use(compression());
app.use(corsMiddleware);
app.use(rateLimit({ windowMs: 60_000, limit: parseIntWithDefault(process.env.GATEWAY_RATE_LIMIT_MAX, 120), standardHeaders: true, legacyHeaders: false }));

const authRateLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: parseIntWithDefault(process.env.AUTH_RATE_LIMIT_MAX, 20),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many authentication attempts, please try again later." },
});

app.use((req, res, next) => {
  req.requestId = req.get("X-Request-Id") || crypto.randomUUID();
  res.setHeader("X-Request-Id", req.requestId);
  next();
});

app.use("/api", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Pragma", "no-cache");
  next();
});

app.use((req, res, next) => {
  const rawPath = String(req.originalUrl || "").split("?")[0];
  if (UNSAFE_PATH_PATTERN.test(rawPath)) {
    return res.status(400).json({ success: false, message: "Invalid request path", requestId: req.requestId });
  }
  try {
    const parsed = new URL(req.originalUrl, "http://gateway.local");
    if (parsed.pathname.startsWith("/internal") || parsed.pathname.includes("/internal/")) {
      return res.status(403).json({ success: false, message: "Forbidden path", requestId: req.requestId });
    }
    req.normalizedPathname = parsed.pathname;
    req.normalizedSearch = parsed.search;
    return next();
  } catch {
    return res.status(400).json({ success: false, message: "Invalid request path", requestId: req.requestId });
  }
});

const jsonParser = express.json({ limit: "1mb" });
app.use((req, res, next) => {
  const contentType = req.get("content-type") || "";
  if (contentType.toLowerCase().includes("application/json")) {
    return jsonParser(req, res, next);
  }
  return next();
});

const isAsymmetric = ["RS256", "ES256"].includes(jwtAlgorithm);
const publicKey = normalizeKey(process.env.JWT_PUBLIC_KEY);
const sharedPrivateKey = normalizeKey(process.env.JWT_PRIVATE_KEY);
const userSecretKey = normalizeKey(process.env.SECRET_KEY);
const adminSecretKey = normalizeKey(process.env.ADMIN_SECRET_KEY);

const jwtVerifyCandidates = isAsymmetric
  ? (publicKey ? [{ key: publicKey, isUserOnlyKey: false }] : [])
  : [
      ...(sharedPrivateKey ? [{ key: sharedPrivateKey, isUserOnlyKey: false }] : []),
      ...(userSecretKey ? [{ key: userSecretKey, isUserOnlyKey: Boolean(adminSecretKey && adminSecretKey !== userSecretKey) }] : []),
      ...(adminSecretKey && adminSecretKey !== userSecretKey ? [{ key: adminSecretKey, isUserOnlyKey: false }] : []),
    ];

if (!jwtVerifyCandidates.length) {
  throw new Error(
    isAsymmetric
      ? "Missing JWT_PUBLIC_KEY for asymmetric token verification"
      : "Missing JWT secret: set JWT_PUBLIC_KEY, JWT_PRIVATE_KEY, or SECRET_KEY in the gateway environment"
  );
}

function identity(req, res, next) {
  const fullPath = req.normalizedPathname || (req.baseUrl + req.path);
  const isResetPassword =
    ["PUT", "POST"].includes(req.method) && resetPasswordExactPattern.test(fullPath);
  if (req.method === "OPTIONS" || publicPaths.has(fullPath) || isResetPassword) return next();
  const token = req.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ success: false, message: "Authorization required", requestId: req.requestId });

  for (const candidate of jwtVerifyCandidates) {
    try {
      const decoded = jwt.verify(token, candidate.key, {
        algorithms: [jwtAlgorithm],
        issuer: "auth-service",
        audience: "clp-api",
      });
      const role = String(decoded?.role || "").toLowerCase();
      if (candidate.isUserOnlyKey && ["admin", "super_admin"].includes(role)) {
        continue;
      }
      req.identity = decoded;
      return next();
    } catch {
      // Try the next key; if none match, reject below.
    }
  }
  return res.status(401).json({ success: false, message: "Invalid or expired token", requestId: req.requestId });
}

function proxy(service) {
  return async (req, res) => {
    const startedAt = Date.now();
    const safeRelativeUrl = `${req.normalizedPathname || req.originalUrl}${req.normalizedSearch || ""}`;
    const target = new URL(safeRelativeUrl, services[service]);
    const expectedOrigin = new URL(services[service]).origin;
    if (target.origin !== expectedOrigin) {
      return res.status(400).json({ success: false, message: "Invalid upstream target", requestId: req.requestId });
    }

    const headers = { "X-Request-Id": req.requestId };
    if (req.get("content-type")) headers["content-type"] = req.get("content-type");
    if (req.get("authorization")) headers.authorization = req.get("authorization");
    if (req.get("idempotency-key")) headers["idempotency-key"] = req.get("idempotency-key");
    if (req.identity) {
      headers["X-User-Id"] = req.identity.sub;
      headers["X-User-Role"] = req.identity.role;
      headers["X-User-Permissions"] = JSON.stringify(req.identity.permissions || []);
    }
    if (isCircuitOpen(service)) {
      logProxy({ requestId: req.requestId, callerService: "api-gateway", targetService: service, method: req.method, status: 503, latencyMs: Date.now() - startedAt, error: "CircuitOpen" });
      return res.status(503).json({ success: false, message: "Downstream service temporarily unavailable", requestId: req.requestId, service });
    }

    let requestBody;
    let duplex;
    if (!["GET", "HEAD"].includes(req.method)) {
      const contentType = (req.get("content-type") || "").toLowerCase();
      if (contentType.includes("application/json")) {
        requestBody = JSON.stringify(req.body);
      } else if (!req.readableEnded) {
        requestBody = Readable.toWeb(req);
        duplex = "half";
      }
    }

    const maxAttempts = isReadMethod(req.method) ? readRetryCount + 1 : 1;
    const deadlineAt = Date.now() + timeoutMs;
    let lastError;
    try {
      let response;
      for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        const remainingMs = deadlineAt - Date.now();
        if (remainingMs <= 0) {
          const timeoutErr = new Error("Upstream request deadline exceeded");
          timeoutErr.name = "AbortError";
          throw timeoutErr;
        }
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), remainingMs);
        try {
          response = await fetch(target, {
            method: req.method,
            headers,
            body: requestBody,
            ...(duplex ? { duplex } : {}),
            signal: controller.signal,
          });
          if (!isReadMethod(req.method) || response.status < 500 || attempt === maxAttempts) break;
        } catch (error) {
          lastError = error;
          if (!isReadMethod(req.method) || attempt === maxAttempts) throw error;
        } finally { clearTimeout(timer); }
        const jitterMs = Math.min(50 * attempt + Math.floor(Math.random() * 50), Math.max(0, deadlineAt - Date.now()));
        if (jitterMs > 0) await sleep(jitterMs);
      }

      if (!response.ok) {
        let downstreamBody = {};
        try { downstreamBody = await response.json(); } catch { /* Downstream response is not JSON. */ }
        const message = downstreamBody.message || downstreamBody.error || `Downstream ${service} service returned an error`;
        recordCircuitResult(service, response.status < 500);
        logProxy({ requestId: req.requestId, callerService: "api-gateway", targetService: service, method: req.method, status: response.status, latencyMs: Date.now() - startedAt });
        return res.status(response.status).json({
          success: false,
          message,
          requestId: req.requestId,
          service,
          ...(downstreamBody.code ? { code: downstreamBody.code } : {}),
          ...(downstreamBody.errors ? { errors: downstreamBody.errors } : {}),
          ...(downstreamBody.data ? { data: downstreamBody.data } : {}),
        });
      }
      recordCircuitResult(service, true);
      const declaredLength = Number.parseInt(response.headers.get("content-length") || "", 10);
      if (Number.isFinite(declaredLength) && declaredLength > maxProxyResponseBytes) {
        return res.status(502).json({ success: false, message: "Downstream response exceeded size limit", requestId: req.requestId, service });
      }
      res.status(response.status);
      for (const [name, value] of response.headers) {
        if (["content-type", "set-cookie", "content-disposition"].includes(name)) res.setHeader(name, value);
      }
      if (!response.body) {
        res.end();
      } else {
        let totalBytes = 0;
        const sizeGuard = new Transform({
          transform(chunk, _encoding, cb) {
            totalBytes += chunk.length;
            if (totalBytes > maxProxyResponseBytes) {
              cb(Object.assign(new Error("Downstream response exceeded size limit"), { status: 502 }));
              return;
            }
            cb(null, chunk);
          },
        });
        await pipeAsync(Readable.fromWeb(response.body), sizeGuard, res);
      }
      logProxy({ requestId: req.requestId, callerService: "api-gateway", targetService: service, method: req.method, status: response.status, latencyMs: Date.now() - startedAt });
    } catch (error) {
      const status = error.status || (error.name === "AbortError" ? 504 : 502);
      if (status >= 500) recordCircuitResult(service, false);
      logProxy({ requestId: req.requestId, callerService: "api-gateway", targetService: service, method: req.method, status, latencyMs: Date.now() - startedAt, error: lastError?.name || error.name });
      res.status(status).json({ success: false, message: status === 413 ? "Payload too large" : "Downstream service unavailable", requestId: req.requestId, service });
    }
  };
}

app.get("/health", (req, res) => res.json({ status: "ok", requestId: req.requestId }));
app.get("/ready", (req, res) => {
  if (!jwtVerifyCandidates.length) {
    return res.status(503).json({ status: "not_ready", requestId: req.requestId });
  }
  return res.json({ status: "ready", requestId: req.requestId });
});
app.use(["/api/v1/login", "/api/v1/register", "/api/v1/forgot-password", "/api/v1/reset-password"], authRateLimiter);
app.use("/api/v1", identity);
app.use(["/api/v1/register", "/api/v1/login", "/api/v1/logout", "/api/v1/forgot-password", "/api/v1/reset-password", "/api/v1/user", "/api/v1/access", "/api/v1/module", "/api/v1/role-modules", "/api/v1/user-permissions"], proxy("auth"));
// Phase 3: Product Service owns categories and products.
app.use(["/api/v1/products", "/api/v1/category"], proxy("product"));
// Phase 4: Loyalty Service owns loyalty transactions and point balances.
app.use(["/api/v1/purchases", "/api/v1/rewards", "/api/v1/redemptions", "/api/v1/dashboard"], proxy("loyalty"));
app.use(["/api/v1/cms", "/api/v1/editor"], proxy("admin"));
app.use((req, res) => res.status(404).json({ success: false, message: "Route not found", requestId: req.requestId }));

app.use((err, req, res, _next) => {
  if (err?.message === "Not allowed by CORS") {
    return res.status(403).json({ success: false, message: "Origin not allowed by CORS", requestId: req.requestId });
  }
  if (err?.type === "entity.parse.failed" || err instanceof SyntaxError) {
    return res.status(400).json({ success: false, message: "Malformed JSON request body", requestId: req.requestId });
  }
  if (err?.type === "entity.too.large" || err?.status === 413) {
    return res.status(413).json({ success: false, message: "Payload too large", requestId: req.requestId });
  }
  logger.error({ err, requestId: req.requestId, component: "api-gateway" }, "Unhandled gateway error");
  return res.status(500).json({ success: false, message: "Internal server error", requestId: req.requestId });
});

export default app;
