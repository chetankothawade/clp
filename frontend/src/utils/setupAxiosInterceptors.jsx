import axios from "axios";
import toast from "react-hot-toast";
import http from "./http";
import { logout, selectPortalAuth } from "../redux/authSlice";
import { isAdminPath } from "./portal";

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

export const setupAxiosInterceptors = (store) => {
  http.interceptors.request.use(
    (config) => {
      const isAdminPortal = isAdminPath(window.location.pathname);
      const state = store.getState();
      const portalAuth = selectPortalAuth(state, isAdminPortal);
      const token = portalAuth?.token;

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      return config;
    },
    (error) => Promise.reject(error)
  );

  http.interceptors.response.use(
    (response) => response,
    (error) => {
      if (axios.isCancel(error) || error?.code === "ERR_CANCELED") {
        return Promise.reject(error);
      }

      if (error.response) {
        const { status, data } = error.response;

        if (status === 401) {
          showToastOnce(data?.message || "Session expired. Please login again.");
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
          showToastOnce(data?.message || "Forbidden. No access rights.");
        } else if (status >= 500) {
          showToastOnce("Server error. Try again later.");
        }
      } else {
        showToastOnce("Network error. Check your connection.");
      }

      return Promise.reject(error);
    }
  );
};
