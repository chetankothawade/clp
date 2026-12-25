// Handle URL-safe base64 JWT segments in both browsers (atob + UTF-8) and Node test environments.
const decodeBase64Url = (segment = "") => {
  const normalized = String(segment).replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  const base64 = `${normalized}${padding}`;

  if (typeof atob === "function") {
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  if (typeof globalThis.Buffer === "function") {
    return globalThis.Buffer.from(base64, "base64").toString("utf8");
  }

  return "";
};

export const isValidTokenFormat = (token) => {
  if (typeof token !== "string") return false;
  const trimmed = token.trim();
  return trimmed.length > 0 && !/\s/.test(trimmed);
};

export const parseJwtPayload = (token) => {
  if (!isValidTokenFormat(token)) return null;
  const parts = token.trim().split(".");
  if (parts.length !== 3 || !parts[1]) return null;

  try {
    const decoded = decodeBase64Url(parts[1]);
    const parsed = JSON.parse(decoded);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
};

/**
 * Checks JWT `exp` claim with a small clock-skew buffer; opaque non-JWT tokens are treated as non-expired.
 * @param {string} token
 * @param {number} [skewSeconds=5]
 * @returns {boolean}
 */
export const isTokenExpired = (token, skewSeconds = 5) => {
  const payload = parseJwtPayload(token);
  if (!payload || typeof payload.exp !== "number") {
    return false;
  }
  return payload.exp * 1000 <= Date.now() + skewSeconds * 1000;
};

export const isUsableToken = (token) =>
  isValidTokenFormat(token) && !isTokenExpired(token);
