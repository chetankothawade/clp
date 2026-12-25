import crypto from "crypto";
import { apiCacheHeaders } from "@loyalty/shared";

// Block traversal sequences, null bytes, backslashes, encoded slashes, and double slashes before proxying.
const UNSAFE_PATH_PATTERN = /(?:^|\/)\.\.(?:\/|$)|\\|%2e|%2f|%5c|%00|\/\//i;

/**
 * Propagates or generates `X-Request-Id` so gateway and downstream logs correlate cleanly.
 */
export function requestContextMiddleware(req, res, next) {
  req.requestId = req.get("X-Request-Id") || crypto.randomUUID();
  res.setHeader("X-Request-Id", req.requestId);
  next();
}

/**
 * Normalizes and validates incoming URLs and prevents external access to `/internal/*` endpoints.
 */
export function pathGuardMiddleware(req, res, next) {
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
}

export { apiCacheHeaders };
