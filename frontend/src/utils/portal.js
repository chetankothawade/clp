export const ADMIN_ROLES = new Set(["admin", "super_admin", "editor"]);

export const isAdminRole = (role) =>
  ADMIN_ROLES.has(String(role || "").trim().toLowerCase());

export const isAdminPath = (pathname = "") =>
  /^\/admin(\/|$)/.test(String(pathname));

export const getPortalBase = (pathname = "") =>
  isAdminPath(pathname) ? "/admin" : "";

export const withPortalPrefix = (path = "/", pathname = "") => {
  const base = getPortalBase(pathname);
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (!base) return normalized;
  if (normalized === base || normalized.startsWith(`${base}/`)) return normalized;
  return normalized === "/" ? `${base}/dashboard` : `${base}${normalized}`;
};
