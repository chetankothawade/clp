// src/App.jsx
import React, { Suspense, useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Toaster } from "react-hot-toast";

import ErrorBoundary from "./components/ErrorBoundary";
import Loader from "./components/Loader";
import { PrivateRoute } from "./components/PrivateRoute";
import { PublicRoute } from "./components/PublicRoute";
import usePageTitle from "./hooks/usePageTitle";
import { initAuth, selectAdminAuth, selectUserAuth } from "./redux/authSlice";
import { isAdminRole } from "./utils/portal";
import { isUsableToken } from "./utils/token";

const AuthRoutes = React.lazy(() => import("./routes/AuthRoutes"));
const AdminRoutes = React.lazy(() => import("./routes/AdminRoutes"));
const UserRoutes = React.lazy(() => import("./routes/UserRoutes"));

const AUTH_PAGES = [
  "login",
  "register",
  "forgot-password",
  "reset-password",
  "register-success",
];

function App() {
  const dispatch = useDispatch();
  const adminAuth = useSelector(selectAdminAuth);
  const userAuth = useSelector(selectUserAuth);

  useEffect(() => {
    // Re-sync Redux auth state across browser tabs whenever portal storage keys change.
    const handleStorageSync = (event) => {
      if (
        !event.key ||
        event.key.startsWith("admin_") ||
        event.key.startsWith("customer_")
      ) {
        dispatch(initAuth());
      }
    };

    window.addEventListener("storage", handleStorageSync);
    return () => window.removeEventListener("storage", handleStorageSync);
  }, [dispatch]);

  // Evaluate admin and customer sessions independently so one portal login never overrides the other.
  const adminToken = adminAuth?.token || localStorage.getItem("admin_auth_token");
  const adminRole = adminAuth?.role || adminAuth?.user?.role || localStorage.getItem("admin_role");
  const isAdminAuthenticated = isUsableToken(adminToken) && isAdminRole(adminRole);

  const userToken = userAuth?.token || localStorage.getItem("customer_auth_token");
  const userRole = userAuth?.role || userAuth?.user?.role || localStorage.getItem("customer_role");
  const isUserAuthenticated = isUsableToken(userToken) && !isAdminRole(userRole);

  usePageTitle("Customer Loyalty Program");

  return (
    <>
      <Toaster
        position="top-center"
        reverseOrder={false}
        toastOptions={{
          style: {
            background: "var(--nack-surface)",
            color: "var(--nack-text)",
            border: "1px solid var(--nack-border-subtle)",
          },
          success: {
            iconTheme: {
              primary: "#16A34A",
              secondary: "#FFFFFF",
            },
          },
          error: {
            iconTheme: {
              primary: "#DC2626",
              secondary: "#FFFFFF",
            },
          },
        }}
      />

      <ErrorBoundary>
        <Suspense fallback={<Loader />}>
          <Routes>
            {/* Admin Public Auth Routes (/admin/login, /admin/register, ...) */}
            <Route
              element={
                <PublicRoute
                  isAuthenticated={isAdminAuthenticated}
                  redirectTo="/admin/dashboard"
                />
              }
            >
              {AUTH_PAGES.map((page) => (
                <Route
                  key={`admin-${page}`}
                  path={`/admin/${page}`}
                  element={<AuthRoutes page={page} />}
                />
              ))}
              <Route
                path="/admin/reset-password/:token"
                element={<AuthRoutes page="reset-password" />}
              />
            </Route>

            {/* Admin Protected Routes (/admin/*) */}
            <Route
              element={
                <PrivateRoute
                  isAuthenticated={isAdminAuthenticated}
                  redirectTo="/admin/login"
                />
              }
            >
              <Route path="/admin/*" element={<AdminRoutes />} />
            </Route>

            {/* End User Public Auth Routes (/login, /register, ...) */}
            <Route
              element={
                <PublicRoute
                  isAuthenticated={isUserAuthenticated}
                  redirectTo="/dashboard"
                />
              }
            >
              {AUTH_PAGES.map((page) => (
                <Route
                  key={`user-${page}`}
                  path={`/${page}`}
                  element={<AuthRoutes page={page} />}
                />
              ))}
              <Route
                path="/reset-password/:token"
                element={<AuthRoutes page="reset-password" />}
              />
            </Route>

            {/* End User Protected Routes (/*) */}
            <Route
              element={
                <PrivateRoute
                  isAuthenticated={isUserAuthenticated}
                  redirectTo="/login"
                />
              }
            >
              <Route path="/*" element={<UserRoutes />} />
            </Route>
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </>
  );
}

export default App;
