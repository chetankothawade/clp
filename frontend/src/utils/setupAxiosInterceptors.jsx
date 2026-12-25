import axios from "axios";
import toast from "react-hot-toast";
import http from "./http";
import i18n from "../i18n";
import { logout, selectPortalAuth } from "../redux/authSlice";
import { isAdminPath } from "./portal";
import { isUsableToken } from "./token";

// Prevent duplicate error toasts when parallel dashboard/bootstrap calls fail simultaneously.
let toastShown = false;
const showToastOnce = (message) => {
  if (!toastShown) {
    toastShown = true;
    toast.error(message);
    setTimeout(() => {
      toastShown = false;
    }, 3000);
  }
};

const PUBLIC_AUTH_PATHS = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/register-success",
  "/admin/login",
  "/admin/register",
  "/admin/forgot-password",
  "/admin/reset-password",
  "/admin/register-success",
];

const isPublicAuthRoute = (pathname = "") =>
  PUBLIC_AUTH_PATHS.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

// Ensure Bearer tokens are never sent to unintended third-party hosts if an absolute URL is passed.
const isAllowedApiRequestUrl = (url = "", baseURL = "") => {
  const target = String(url || "").trim();
  if (!target.startsWith("http://") && !target.startsWith("https://") && !target.startsWith("//")) {
    return true;
  }

  try {
    const resolvedTarget = new URL(target, window.location.origin);
    const resolvedBase = new URL(baseURL || "/", window.location.origin);
    return resolvedTarget.origin === resolvedBase.origin;
  } catch {
    return false;
  }
};

/**
 * Attaches portal-isolated auth headers, Accept-Language, expiry guards, and global error handling.
 */
export const setupAxiosInterceptors = (store) => {
  http.interceptors.request.use(
    (config) => {
      const pathname = window.location.pathname;
      const isAdminPortal = isAdminPath(pathname);
      const state = store.getState();
      const portalAuth = selectPortalAuth(state, isAdminPortal);
      const token = portalAuth?.token;

      if (token) {
        // Evict locally expired JWTs before issuing network requests and redirect off protected routes.
        if (!isUsableToken(token)) {
          store.dispatch(logout({ role: isAdminPortal ? "admin" : "user" }));
          if (!isPublicAuthRoute(pathname)) {
            window.location.replace(isAdminPortal ? "/admin/login" : "/login");
          }
          return Promise.reject(new axios.Cancel("Session token expired"));
        }

        if (isAllowedApiRequestUrl(config.url, config.baseURL)) {
          config.headers = config.headers || {};
          config.headers.Authorization = `Bearer ${token}`;
        }
      }

      const activeLanguage = i18n?.resolvedLanguage || i18n?.language;
      if (activeLanguage) {
        config.headers = config.headers || {};
        config.headers["Accept-Language"] = activeLanguage;
      }

      return config;
    },
    (error) => Promise.reject(error)
  );

  http.interceptors.response.use(
    (response) => response,
    (error) => {
      // Ignore intentionally aborted requests (component unmount / search change) without showing error toasts.
      if (axios.isCancel(error) || error?.code === "ERR_CANCELED") {
        return Promise.reject(error);
      }

      if (error.response) {
        const { status, data } = error.response;

        if (status === 401) {
          showToastOnce(data?.message || i18n.t("toast.session_expired"));
          const pathname = window.location.pathname;
          const isAdminPortal = isAdminPath(pathname);
          const state = store.getState();
          const portalAuth = selectPortalAuth(state, isAdminPortal);

          if (portalAuth?.token) {
            store.dispatch(logout({ role: isAdminPortal ? "admin" : "user" }));
            if (!isPublicAuthRoute(pathname)) {
              window.location.replace(isAdminPortal ? "/admin/login" : "/login");
            }
          }
        } else if (status === 403) {
          showToastOnce(data?.message || i18n.t("toast.forbidden_access"));
        } else if (status >= 500) {
          showToastOnce(i18n.t("toast.server_error"));
        }
      } else {
        showToastOnce(i18n.t("toast.network_error"));
      }

      return Promise.reject(error);
    }
  );
};
