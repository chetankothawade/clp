// src/hooks/usePageTitle.js
import { useEffect, useMemo } from "react";
import { useLocation } from "react-router-dom";

const APP_SUFFIX = " | Customer Loyalty Program";

const pageTitleConfig = [
  // End User Routes (baseURL/)
  { path: "/", title: "Customer Loyalty Program : Home" },
  { path: "/dashboard", title: "Loyalty Dashboard" },
  { path: "/purchases", title: "Purchases & Points" },
  { path: "/rewards", title: "Rewards Catalog" },
  { path: "/redemptions", title: "My Redemptions" },
  { path: "/guides", title: "Program Info & Guides" },
  { path: "/login", title: "Login" },
  { path: "/register", title: "Register" },
  { path: "/forgot-password", title: "Forgot Password" },
  { path: "/reset-password", title: "Reset Password" },
  { path: /^\/reset-password\/.+$/, title: "Reset Password" },
  { path: "/register-success", title: "Registration Complete" },
  { path: /^\/profile\/[a-zA-Z0-9-]+$/, title: "User Profile" },
  { path: "/server_error", title: "Server Error" },
  { path: "/forbidden", title: "Access Forbidden" },

  // Admin Routes (baseURL/admin)
  { path: "/admin", title: "Admin : Dashboard" },
  { path: "/admin/dashboard", title: "Admin : Dashboard" },
  { path: "/admin/login", title: "Admin : Login" },
  { path: "/admin/register", title: "Admin : Register" },
  { path: "/admin/forgot-password", title: "Admin : Forgot Password" },
  { path: "/admin/reset-password", title: "Admin : Reset Password" },
  { path: /^\/admin\/reset-password\/.+$/, title: "Admin : Reset Password" },
  { path: "/admin/register-success", title: "Admin : Registration Complete" },

  { path: "/admin/user", title: "Admin : User List" },
  { path: "/admin/user/create", title: "Admin : Create User" },
  { path: /^\/admin\/user\/edit\/[a-zA-Z0-9-]+$/, title: "Admin : Edit User" },
  { path: /^\/admin\/user\/view\/[a-zA-Z0-9-]+$/, title: "Admin : View User" },
  { path: /^\/admin\/user\/profile\/[a-zA-Z0-9-]+$/, title: "Admin : User Profile" },

  { path: "/admin/module", title: "Admin : Module List" },
  { path: /^\/admin\/module\/[a-zA-Z0-9-]+$/, title: "Admin : Module List" },
  { path: "/admin/module/create", title: "Admin : Create Module" },
  { path: /^\/admin\/module\/edit\/[a-zA-Z0-9-]+$/, title: "Admin : Edit Module" },
  { path: /^\/admin\/module\/view\/[a-zA-Z0-9-]+$/, title: "Admin : View Module" },
  { path: "/admin/module/permission", title: "Admin : Module Access" },
  { path: /^\/admin\/module\/permission\/[a-zA-Z0-9-]+$/, title: "Admin : Module Access" },
  { path: "/admin/module/permission/role", title: "Admin : Role Module Access" },

  { path: "/admin/categories", title: "Admin : Category List" },
  { path: "/admin/categories/create", title: "Admin : Create Category" },
  { path: /^\/admin\/categories\/edit\/[a-zA-Z0-9-]+$/, title: "Admin : Edit Category" },
  { path: /^\/admin\/categories\/view\/[a-zA-Z0-9-]+$/, title: "Admin : View Category" },
  { path: /^\/admin\/categories\/[a-zA-Z0-9-]+$/, title: "Admin : Sub Category List" },

  { path: "/admin/cms", title: "Admin : CMS Pages" },
  { path: "/admin/cms/create", title: "Admin : Create CMS Page" },
  { path: /^\/admin\/cms\/edit\/[a-zA-Z0-9-]+$/, title: "Admin : Edit CMS Page" },
  { path: /^\/admin\/cms\/view\/[a-zA-Z0-9-]+$/, title: "Admin : View CMS Page" },

  { path: "/admin/products", title: "Admin : Product List" },
  { path: "/admin/products/create", title: "Admin : Create Product" },
  { path: /^\/admin\/products\/edit\/[a-zA-Z0-9-]+$/, title: "Admin : Edit Product" },
  { path: /^\/admin\/products\/view\/[a-zA-Z0-9-]+$/, title: "Admin : View Product" },

  { path: "/admin/rewards", title: "Admin : Reward List" },
  { path: "/admin/rewards/create", title: "Admin : Create Reward" },
  { path: /^\/admin\/rewards\/edit\/[a-zA-Z0-9-]+$/, title: "Admin : Edit Reward" },
  { path: /^\/admin\/rewards\/view\/[a-zA-Z0-9-]+$/, title: "Admin : View Reward" },

  { path: "/admin/server_error", title: "Admin : Server Error" },
  { path: "/admin/forbidden", title: "Admin : Access Forbidden" },
];

function formatTitle(baseTitle) {
  if (!baseTitle) return "Customer Loyalty Program";
  return baseTitle.endsWith(APP_SUFFIX) ? baseTitle : baseTitle + APP_SUFFIX;
}

function resolvePageTitle(pathname, defaultTitle) {
  for (const entry of pageTitleConfig) {
    const { path, title } = entry;

    if (typeof path === "string" && path === pathname) {
      return formatTitle(title);
    }

    if (path instanceof RegExp && path.test(pathname)) {
      return formatTitle(title);
    }
  }

  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return formatTitle(defaultTitle);

  const autoFormatted = segments
    .map((s) => s.replace(/-/g, " ").replace(/\d+/g, "").trim())
    .filter(Boolean)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join(" : ");

  return formatTitle(autoFormatted || defaultTitle);
}

export default function usePageTitle(defaultTitle = "Customer Loyalty Program") {
  const { pathname } = useLocation();

  const pageTitle = useMemo(
    () => resolvePageTitle(pathname, defaultTitle),
    [pathname, defaultTitle]
  );

  useEffect(() => {
    document.title = pageTitle;
  }, [pageTitle]);
}
