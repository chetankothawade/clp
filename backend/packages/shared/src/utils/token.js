import crypto from "crypto";
import jwt from "jsonwebtoken";

// Bound and TTL-cap verified asymmetric JWT payloads to avoid repeating RSA/ECDSA verification on hot paths.
const ASYMMETRIC_ALGORITHMS = new Set(["RS256", "ES256"]);
const PLACEHOLDER_SECRETS = new Set(["replace-me", "changeme", "change-me"]);
const VERIFY_CACHE_MAX = 1000;
const VERIFY_CACHE_TTL_MS = 30_000;
const verifyCache = new Map();

const getCacheKey = (token, key, algorithm) =>
  crypto.createHash("sha256").update(`${algorithm}:${key}:${token}`).digest("hex");

const getCachedVerify = (cacheKey) => {
  const entry = verifyCache.get(cacheKey);
  if (!entry) return null;
  if (Date.now() >= entry.expiresAt) {
    verifyCache.delete(cacheKey);
    return null;
  }
  // Refresh LRU order
  verifyCache.delete(cacheKey);
  verifyCache.set(cacheKey, entry);
  return entry.decoded;
};

const setCachedVerify = (cacheKey, decoded) => {
  if (verifyCache.size >= VERIFY_CACHE_MAX) {
    const oldestKey = verifyCache.keys().next().value;
    if (oldestKey) verifyCache.delete(oldestKey);
  }
  const tokenExpMs = typeof decoded?.exp === "number" ? decoded.exp * 1000 : Infinity;
  const expiresAt = Math.min(Date.now() + VERIFY_CACHE_TTL_MS, tokenExpMs);
  if (expiresAt > Date.now()) {
    verifyCache.set(cacheKey, { decoded, expiresAt });
  }
};

const normalizeKey = (value) => {
  if (!value || typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || PLACEHOLDER_SECRETS.has(trimmed.toLowerCase())) return null;
  return trimmed;
};

const resolveAlgorithm = (overrideAlgorithm) => {
  const algorithm =
    overrideAlgorithm ||
    process.env.JWT_ALGORITHM ||
    (normalizeKey(process.env.JWT_PUBLIC_KEY) ? "RS256" : "HS256");

  if (process.env.NODE_ENV === "production" && !ASYMMETRIC_ALGORITHMS.has(algorithm)) {
    throw new Error("Production services require JWT_ALGORITHM=RS256 or ES256");
  }

  return algorithm;
};

/**
 * Signs an access JWT using asymmetric keys in production or configured HS256 secrets in dev/test.
 *
 * @param {object} payload - Token claims (`sub`, `role`, etc.).
 * @param {object} [options] - Optional `jsonwebtoken` sign overrides.
 * @returns {string} Signed JWT string.
 */
export function signToken(payload, options = {}) {
  const algorithm = resolveAlgorithm(options.algorithm);
  const isAsymmetric = ASYMMETRIC_ALGORITHMS.has(algorithm);
  const isAdmin = ["admin", "super_admin"].includes(String(payload?.role || "").toLowerCase());

  let key;
  if (isAsymmetric) {
    key = normalizeKey(process.env.JWT_PRIVATE_KEY);
  } else {
    key =
      normalizeKey(process.env.JWT_PRIVATE_KEY) ||
      (isAdmin
        ? normalizeKey(process.env.ADMIN_SECRET_KEY) || normalizeKey(process.env.SECRET_KEY)
        : normalizeKey(process.env.SECRET_KEY));
  }

  if (!key) {
    throw new Error("Missing JWT signing key");
  }

  const opts = {
    algorithm,
    issuer: "auth-service",
    audience: "clp-api",
    expiresIn: process.env.JWT_EXPIRES_IN || "15m",
    ...options,
  };
  return jwt.sign(payload, key, opts);
}

/**
 * Verifies an access JWT against asymmetric public keys or role-scoped symmetric secrets.
 *
 * @param {string} token - Raw JWT string.
 * @param {object|string} [opts] - Verification hint (`{ admin: true }` or `"admin"`).
 * @returns {object} Decoded JWT claims.
 */
export function verifyToken(token, opts = {}) {
  const algorithm = resolveAlgorithm();
  const isAsymmetric = ASYMMETRIC_ALGORITHMS.has(algorithm);
  const verifyOptions = {
    algorithms: [algorithm],
    issuer: "auth-service",
    audience: "clp-api",
  };

  if (isAsymmetric) {
    const publicKey = normalizeKey(process.env.JWT_PUBLIC_KEY);
    if (!publicKey) {
      throw new Error("Missing JWT_PUBLIC_KEY for asymmetric token verification");
    }
    const cacheKey = getCacheKey(token, publicKey, algorithm);
    const cached = getCachedVerify(cacheKey);
    if (cached) return cached;
    try {
      const decoded = jwt.verify(token, publicKey, verifyOptions);
      setCachedVerify(cacheKey, decoded);
      return decoded;
    } catch {
      throw new Error("Invalid or expired token");
    }
  }

  const sharedPrivate = normalizeKey(process.env.JWT_PRIVATE_KEY);
  const userKey = sharedPrivate || normalizeKey(process.env.SECRET_KEY);
  const adminKey = sharedPrivate || normalizeKey(process.env.ADMIN_SECRET_KEY);

  // Support both legacy positional string ("admin") and options-object callers.
  let mode = opts;
  if (typeof opts === "string") mode = { admin: opts === "admin" };

  const candidates = mode?.admin
    ? [
        { key: adminKey, isUserOnlyKey: false },
        { key: userKey, isUserOnlyKey: Boolean(adminKey && userKey && adminKey !== userKey) },
      ]
    : [
        { key: userKey, isUserOnlyKey: Boolean(adminKey && userKey && adminKey !== userKey) },
        { key: adminKey, isUserOnlyKey: false },
      ];

  const seenKeys = new Set();
  for (const candidate of candidates) {
    if (!candidate.key || seenKeys.has(candidate.key)) continue;
    seenKeys.add(candidate.key);
    try {
      const decoded = jwt.verify(token, candidate.key, verifyOptions);
      const role = String(decoded?.role || "").toLowerCase();
      // Reject admin-role tokens signed with the non-admin HS256 fallback key when separate keys exist.
      if (candidate.isUserOnlyKey && ["admin", "super_admin"].includes(role)) {
        continue;
      }
      return decoded;
    } catch {
      // Try the next key; if none match, throw below.
    }
  }

  throw new Error("Invalid or expired token");
}

export default { signToken, verifyToken };
