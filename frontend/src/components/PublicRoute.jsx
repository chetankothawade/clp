// src/components/PublicRoute.jsx
import React from "react";
import { Navigate, Outlet } from "react-router-dom";

export function PublicRoute({ element, isAuthenticated, redirectTo = "/dashboard" }) {
  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }
  return element ?? <Outlet />;
}
