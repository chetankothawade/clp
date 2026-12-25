// src/components/ProtectedRoute.jsx
import React, { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Loader from "../components/Loader";
import { selectPortalAuth } from "../redux/authSlice";
import { fetchAccess } from "../redux/accessSlice";
import { hasModulePermission, hasRoleModuleAccess } from "../utils/permissions";
import { isAdminPath } from "../utils/portal";

/**
 * Route guard enforcing role allowlists, super-admin bypass, lazy permission loading, and module RBAC.
 */
const ProtectedRoute = ({ element, permission = "view", module, allowedRoles }) => {
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const isAdminPortal = isAdminPath(pathname);
  const forbiddenPath = isAdminPortal ? "/admin/forbidden" : "/forbidden";

  const userData = useSelector((state) => selectPortalAuth(state, isAdminPortal));
  const { list, roleModules, loading, loaded, error } = useSelector((state) => state.access);

  const role = String(userData?.role || userData?.user?.role || "").toLowerCase();
  const hasFullAdminAccess = role === "super_admin" || role === "system_admin";

  useEffect(() => {
    // Super/system admins bypass granular RBAC lookups; fetch user access matrix once for other roles.
    if (!hasFullAdminAccess && userData?.user?.uuid && !loading && !loaded) {
      dispatch(fetchAccess(userData.user.uuid));
    }
  }, [dispatch, hasFullAdminAccess, userData?.user?.uuid, loaded, loading]);

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    const normalizedAllowed = allowedRoles.map((r) => String(r).toLowerCase());
    if (!normalizedAllowed.includes(role)) {
      return <Navigate to={forbiddenPath} replace />;
    }
    if (!module) {
      return element;
    }
  }

  if (hasFullAdminAccess) {
    return element;
  }

  if (loading || !loaded) return <Loader />;

  if (error) return <Navigate to={forbiddenPath} replace />;

  if (!hasRoleModuleAccess(userData, roleModules, module)) {
    return <Navigate to={forbiddenPath} replace />;
  }

  if (!hasModulePermission(userData, list, module, permission)) {
    return <Navigate to={forbiddenPath} replace />;
  }

  return element;
};

export default ProtectedRoute;
