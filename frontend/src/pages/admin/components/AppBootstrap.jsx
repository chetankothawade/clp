import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { selectPortalAuth } from "../../../redux/authSlice";
import { fetchModules } from "../../../redux/modulesSlice";
import { fetchAccess } from "../../../redux/accessSlice";
import { isAdminPath } from "../../../utils/portal";

/**
 * Preloads admin sidebar navigation and user RBAC permissions once per active admin session.
 */
const AppBootstrap = ({ children }) => {
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const isAdminPortal = isAdminPath(pathname);
  const activeAuth = useSelector((state) => selectPortalAuth(state, isAdminPortal));
  const { loading: modulesLoading, loaded: modulesLoaded } = useSelector((state) => state.modules);
  const { loading: accessLoading, loaded: accessLoaded } = useSelector((state) => state.access);

  const token = activeAuth?.token;
  const userUuid = activeAuth?.user?.uuid;
  const role = String(activeAuth?.role || activeAuth?.user?.role || "").toLowerCase();
  const hasFullAdminAccess = role === "super_admin" || role === "system_admin";

  useEffect(() => {
    if (!token || !userUuid) return;

    if (isAdminPortal && !modulesLoaded && !modulesLoading) {
      dispatch(fetchModules());
    }

    if (isAdminPortal && !hasFullAdminAccess && !accessLoaded && !accessLoading) {
      dispatch(fetchAccess(userUuid));
    }
  }, [
    accessLoaded,
    accessLoading,
    dispatch,
    hasFullAdminAccess,
    isAdminPortal,
    modulesLoaded,
    modulesLoading,
    token,
    userUuid,
  ]);

  return children;
};

export default AppBootstrap;
