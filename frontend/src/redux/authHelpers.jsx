import { useCallback } from "react";
import { useDispatch } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { loginSuccess, logout } from "./authSlice";
import { isAdminPath, isAdminRole } from "../utils/portal";

/**
 * Exposes memoized authentication actions for login, portal-scoped logout, and profile resync.
 */
export const useAuthHandlers = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleLogin = useCallback(
    (user, token, role) => {
      const resolvedRole = role || user?.role || "user";
      dispatch(loginSuccess({ user, token, role: resolvedRole }));
      const target = isAdminRole(resolvedRole) ? "/admin/dashboard" : "/dashboard";
      navigate(target, { replace: true });
    },
    [dispatch, navigate]
  );

  const handleLogout = useCallback(
    (response, role) => {
      const isAdminPortal = isAdminPath(pathname);
      dispatch(logout({ role: role || (isAdminPortal ? "admin" : "user") }));
      toast.success(response?.data?.message || "Logged out successfully");
      navigate(isAdminPortal ? "/admin/login" : "/login", { replace: true });
    },
    [dispatch, navigate, pathname]
  );

  // Updates stored user details after profile edits without issuing a navigation redirect.
  const handleLoginAuth = useCallback(
    (user, token, role) => {
      dispatch(loginSuccess({ user, token, role: role || user?.role }));
    },
    [dispatch]
  );

  return { handleLogin, handleLogout, handleLoginAuth };
};
