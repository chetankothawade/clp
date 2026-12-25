export const ADMIN_ROLES = new Set(["admin", "super_admin", "editor"]);

/** Returns true when the given role belongs to the admin management portal. */
export const isAdminRole = (role) =>
  ADMIN_ROLES.has(String(role || "").trim().toLowerCase());

/** Matches exact `/admin` or `/admin/*` paths without false positives like `/administrator`. */
export const isAdminPath = (pathname = "") =>
  /^\/admin(\/|$)/.test(String(pathname));

export const getPortalBase = (pathname = "") =>
  isAdminPath(pathname) ? "/admin" : "";

/** Prefixes relative portal routes with `/admin` when rendered inside the admin portal. */
export const withPortalPrefix = (path = "/", pathname = "") => {
  const base = getPortalBase(pathname);
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (!base) return normalized;
  if (normalized === base || normalized.startsWith(`${base}/`)) return normalized;
  return normalized === "/" ? `${base}/dashboard` : `${base}${normalized}`;
};
