import { useMemo } from "react";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { selectPortalAuth } from "../redux/authSlice";
import { hasModulePermission } from "../utils/permissions";
import { isAdminPath } from "../utils/portal";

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
