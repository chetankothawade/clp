import React, { lazy } from "react";

const AUTH_PAGE_MAP = {
  login: lazy(() => import("../pages/admin/auth/Login")),
  register: lazy(() => import("../pages/admin/auth/Register")),
  "forgot-password": lazy(() => import("../pages/admin/auth/ForgotPassword")),
  "reset-password": lazy(() => import("../pages/admin/auth/ResetPassword")),
  "register-success": lazy(() => import("../pages/admin/auth/RegisterSuccess")),
};

function AuthRoutes({ page = "login" }) {
  const PageComponent = AUTH_PAGE_MAP[page];
  return PageComponent ? <PageComponent /> : null;
}

export default AuthRoutes;
