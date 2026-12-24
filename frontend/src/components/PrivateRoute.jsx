// src/components/PrivateRoute.jsx
import React from "react";
import { Navigate, Outlet } from "react-router-dom";

export function PrivateRoute({ element, isAuthenticated, redirectTo = "/login" }) {
  if (!isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }
  return element ?? <Outlet />;
}
