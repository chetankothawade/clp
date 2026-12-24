// src/redux/hooks/useAuthContext.jsx
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { selectPortalAuth } from "../authSlice";
import { isAdminPath } from "../../utils/portal";

export const useAuthContext = () => {
  const { pathname } = useLocation();
  const isAdminPortal = isAdminPath(pathname);
  const portalAuth = useSelector((state) => selectPortalAuth(state, isAdminPortal));
  const authUser = portalAuth?.user ?? null;

  return {
    isAdminPortal,
    isCustomer: !isAdminPortal,
    authType: isAdminPortal ? "admin" : "customer",
    isAuthenticated: Boolean(portalAuth?.token),
    authUser,
    authUuid: authUser?.uuid ?? null,
    authUserName: authUser?.name ?? (isAdminPortal ? "Admin" : "User"),
    authUserRole: portalAuth?.role ?? authUser?.role ?? (isAdminPortal ? "admin" : "user"),
    authUserStatus: authUser?.status ?? null,
  };
};
