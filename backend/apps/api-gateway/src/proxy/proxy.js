import { Readable, Transform, pipeline } from "stream";
import { promisify } from "util";

const pipeAsync = promisify(pipeline);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const isReadMethod = (method) => ["GET", "HEAD", "OPTIONS"].includes(method);
const FORWARDED_RESPONSE_HEADERS = new Set(["content-type", "set-cookie", "content-disposition"]);

/**
 * Creates a downstream HTTP proxy handler with circuit-breaking, shared deadline enforcement,
 * read-only retries, identity header forwarding, and streamed response size caps.
 *
 * @param {object} config
 * @param {Record<string, string>} config.services - Base URLs keyed by logical service name.
 * @param {number} config.timeoutMs - Total request deadline budget in milliseconds across attempts.
 * @param {number} config.readRetryCount - Number of retries allowed for safe read methods.
 * @param {number} config.maxResponseBytes - Maximum streamed upstream payload bytes allowed.
 * @param {object} config.circuitBreaker - Circuit breaker instance.
 * @param {object} config.logger - Logger instance.
 * @returns {(service: string) => import("express").RequestHandler}
 */
export function createProxy({ services, timeoutMs, readRetryCount, maxResponseBytes, circuitBreaker, logger }) {
  const logProxy = (entry) => logger.info({ component: "api-gateway", ...entry }, "Gateway proxy request");

  return (service) => async (req, res) => {
    const startedAt = Date.now();
    const safeRelativeUrl = `${req.normalizedPathname || req.originalUrl}${req.normalizedSearch || ""}`;
    const target = new URL(safeRelativeUrl, services[service]);
    // Defend against protocol-relative or host-injected paths redirecting the upstream URL.
    if (target.origin !== new URL(services[service]).origin) {
      return res.status(400).json({ success: false, message: "Invalid upstream target", requestId: req.requestId });
    }

    if (circuitBreaker.isOpen(service)) {
      logProxy({ requestId: req.requestId, callerService: "api-gateway", targetService: service, method: req.method, status: 503, latencyMs: Date.now() - startedAt, error: "CircuitOpen" });
      return res.status(503).json({ success: false, message: "Downstream service temporarily unavailable", requestId: req.requestId, service });
    }

    const headers = { "X-Request-Id": req.requestId };
    for (const key of ["content-type", "authorization", "idempotency-key", "accept-language"]) {
      const value = req.get(key);
      if (value) headers[key] = value;
    }
    if (req.identity) {
      headers["X-User-Id"] = req.identity.sub;
      headers["X-User-Role"] = req.identity.role;
      headers["X-User-Permissions"] = JSON.stringify(req.identity.permissions || []);
    }

    let requestBody;
    let duplex;
    if (!["GET", "HEAD"].includes(req.method)) {
      const contentType = (req.get("content-type") || "").toLowerCase();
      if (contentType.includes("application/json")) {
        requestBody = JSON.stringify(req.body);
      } else if (!req.readableEnded) {
        // Stream multipart/binary payloads directly without buffering whole files in gateway memory; Fetch requires `duplex: "half"`.
        requestBody = Readable.toWeb(req);
        duplex = "half";
      }
    }

    // Retry only safe/idempotent HTTP methods (GET/HEAD/OPTIONS) and share one overall deadline across attempts.
    const maxAttempts = isReadMethod(req.method) ? readRetryCount + 1 : 1;
    const deadlineAt = Date.now() + timeoutMs;
    let lastError;
    try {
      let response;
      for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        const remainingMs = deadlineAt - Date.now();
        if (remainingMs <= 0) {
          throw Object.assign(new Error("Upstream request deadline exceeded"), { name: "AbortError" });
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
        } finally {
          clearTimeout(timer);
        }
        const jitterMs = Math.min(50 * attempt + Math.floor(Math.random() * 50), Math.max(0, deadlineAt - Date.now()));
        if (jitterMs > 0) await sleep(jitterMs);
      }

      if (!response.ok) {
        let downstreamBody = {};
        try { downstreamBody = await response.json(); } catch { /* Downstream response is not JSON. */ }
        const message = downstreamBody.message || downstreamBody.error || `Downstream ${service} service returned an error`;
        circuitBreaker.recordResult(service, response.status < 500);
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

      circuitBreaker.recordResult(service, true);
      const declaredLength = Number.parseInt(response.headers.get("content-length") || "", 10);
      if (Number.isFinite(declaredLength) && declaredLength > maxResponseBytes) {
        return res.status(502).json({ success: false, message: "Downstream response exceeded size limit", requestId: req.requestId, service });
      }

      res.status(response.status);
      for (const [name, value] of response.headers) {
        if (FORWARDED_RESPONSE_HEADERS.has(name)) res.setHeader(name, value);
      }

      if (!response.body) {
        res.end();
      } else {
        let totalBytes = 0;
        // Enforce the byte cap during streaming as well, since chunked responses may omit Content-Length.
        const sizeGuard = new Transform({
          transform(chunk, _encoding, cb) {
            totalBytes += chunk.length;
            if (totalBytes > maxResponseBytes) {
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
      if (status >= 500) circuitBreaker.recordResult(service, false);
      logProxy({ requestId: req.requestId, callerService: "api-gateway", targetService: service, method: req.method, status, latencyMs: Date.now() - startedAt, error: lastError?.name || error.name });
      res.status(status).json({ success: false, message: status === 413 ? "Payload too large" : "Downstream service unavailable", requestId: req.requestId, service });
    }
  };
}
