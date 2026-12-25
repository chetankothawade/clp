/**
 * Case-insensitive permission matcher with action alias support.
 * Backend creates ["create", "read", "update", "delete", "approve"] while
 * some UI checks query ["view", "edit", "status"].
 */
const PERMISSION_ALIASES = {
  view: ["view", "read"],
  read: ["read", "view"],
  edit: ["edit", "update"],
  update: ["update", "edit"],
  status: ["status", "approve"],
  approve: ["approve", "status"],
};

/**
 * Checks whether the current user possesses the requested action permission on a module.
 */
export const hasModulePermission = (userData, accessList, moduleName, permission = "view") => {
  if (!userData || !moduleName) return false;

  const role = String(userData.role || "").toLowerCase();
  if (role === "super_admin" || role === "system_admin") {
    return true;
  }

  if (!accessList || typeof accessList !== "object") {
    return false;
  }

  const targetModule = String(moduleName).toLowerCase();
  const matchedKey = Object.keys(accessList).find(
    (key) => key.toLowerCase() === targetModule
  );

  if (!matchedKey) return false;

  const modulePermissions = accessList[matchedKey];
  if (!Array.isArray(modulePermissions) || modulePermissions.length === 0) {
    return false;
  }

  const normalizedPermissions = modulePermissions.map((p) => String(p).toLowerCase());
  const requested = String(permission).toLowerCase();
  const acceptable = PERMISSION_ALIASES[requested] || [requested];

  return acceptable.some((perm) => normalizedPermissions.includes(perm));
};

/**
 * Checks whether the user's role grants access to the given top-level module.
 */
export const hasRoleModuleAccess = (userData, roleModules = [], moduleName) => {
  if (!userData || !moduleName) return false;

  const role = String(userData.role || "").toLowerCase();
  if (role === "super_admin" || role === "system_admin") {
    return true;
  }

  if (!Array.isArray(roleModules) || roleModules.length === 0) {
    return false;
  }

  const targetModule = String(moduleName).toLowerCase();
  return roleModules.some((mod) => String(mod).toLowerCase() === targetModule);
};
