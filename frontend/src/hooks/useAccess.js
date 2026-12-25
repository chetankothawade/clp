import { useMemo } from "react";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { selectPortalAuth } from "../redux/authSlice";
import { hasModulePermission } from "../utils/permissions";
import { isAdminPath } from "../utils/portal";

/**
 * Evaluates whether the active portal user has permission to perform an action on a module.
 * @param {string} moduleName - Case-insensitive module name (e.g., "Users", "Products").
 * @param {string} [permission] - Action key ("view", "create", "edit", "delete", "status").
 * @returns {boolean}
 */
const useAccess = (moduleName, permission) => {
  const { pathname } = useLocation();
  const isAdminPortal = isAdminPath(pathname);
  const userData = useSelector((state) => selectPortalAuth(state, isAdminPortal));
  const accessList = useSelector((state) => state.access?.list);

  return useMemo(
    () => hasModulePermission(userData, accessList, moduleName, permission),
    [userData, accessList, moduleName, permission]
  );
};

export default useAccess;
