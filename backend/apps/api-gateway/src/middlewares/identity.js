import { verifyToken } from "@loyalty/shared";

const PUBLIC_PATHS = new Set(["/api/v1/register", "/api/v1/login", "/api/v1/forgot-password"]);
const RESET_PASSWORD_EXACT_PATTERN = /^\/api\/v1\/reset-password(?:\/[^/]+)?$/;
const PLACEHOLDER_SECRETS = new Set(["replace-me", "changeme", "change-me"]);

const hasValidKey = (value) => {
  if (!value || typeof value !== "string") return false;
  const trimmed = value.trim();
  return Boolean(trimmed) && !PLACEHOLDER_SECRETS.has(trimmed.toLowerCase());
};

/**
 * Fails gateway startup early when JWT verification keys/secrets are missing or still placeholders.
 */
export function assertGatewayJwtConfig() {
  const jwtAlgorithm = process.env.JWT_ALGORITHM || (hasValidKey(process.env.JWT_PUBLIC_KEY) ? "RS256" : "HS256");
  const isAsymmetric = ["RS256", "ES256"].includes(jwtAlgorithm);

  if (process.env.NODE_ENV === "production" && !isAsymmetric) {
    throw new Error("Production gateway requires JWT_ALGORITHM=RS256 or ES256");
  }

  const configured = isAsymmetric
    ? hasValidKey(process.env.JWT_PUBLIC_KEY)
    : hasValidKey(process.env.JWT_PRIVATE_KEY) || hasValidKey(process.env.SECRET_KEY) || hasValidKey(process.env.ADMIN_SECRET_KEY);

  if (!configured) {
    throw new Error(
      isAsymmetric
        ? "Missing JWT_PUBLIC_KEY for asymmetric token verification"
        : "Missing JWT secret: set JWT_PUBLIC_KEY, JWT_PRIVATE_KEY, or SECRET_KEY in the gateway environment"
    );
  }
}

/**
 * Verifies Bearer tokens at the gateway edge for protected routes and attaches `req.identity`
 * so the proxy can stamp trusted `X-User-*` context headers for downstream services.
 *
 * @param {import("express").Request} req
 * @param {import("express").Response} res
 * @param {import("express").NextFunction} next
 */
export function identityMiddleware(req, res, next) {
  const fullPath = req.normalizedPathname || (req.baseUrl + req.path);
  const isResetPassword = ["PUT", "POST"].includes(req.method) && RESET_PASSWORD_EXACT_PATTERN.test(fullPath);
  if (req.method === "OPTIONS" || PUBLIC_PATHS.has(fullPath) || isResetPassword) return next();

  const token = req.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) {
    return res.status(401).json({ success: false, message: "Authorization required", requestId: req.requestId });
  }

  try {
    req.identity = verifyToken(token);
    return next();
  } catch {
    return res.status(401).json({ success: false, message: "Invalid or expired token", requestId: req.requestId });
  }
}
