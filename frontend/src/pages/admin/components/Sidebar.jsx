// src/pages/admin/components/Sidebar.jsx
import React, { useMemo, useState } from "react";
import SimpleBar from "simplebar-react";
import * as FeatherIcons from "react-feather";
import { Button, Collapse, Container, Nav } from "react-bootstrap";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import SidebarSkeleton from "../../../components/Skeleton/SidebarSkeleton";
import iconNames from "../../../utils/reactFeatherIcons.json";
import { getPortalBase, withPortalPrefix } from "../../../utils/portal";
import { useAuthContext } from "../../../redux/hooks/useAuthContext";

const closeSidebarOnMobile = () => {
  if (window.innerWidth < 1025) {
    document.body.classList.remove("vertical-sidebar-enable");
    document.documentElement.setAttribute("data-sidebar-size", "lg");
  }
};

const iconNameSet = new Set(iconNames);

const ICON_ALIASES = {
  dashboard: "Home",
  modules: "Grid",
  tags: "Tag",
  tag: "Tag",
  users: "Users",
  "file-text": "FileText",
  package: "Package",
  gift: "Gift",
};

const ROUTE_ALIASES = {
  "/users": "/user",
  "/modules": "/module",
  "/category": "/categories",
  "/product": "/products",
  "/reward": "/rewards",
};

const SUPER_ADMIN_FALLBACK_MENU = [
  { id: "fallback-dashboard", name: "Dashboard", labelKey: "nav.dashboard", url: "/dashboard", icon: "Home", children: [] },
  { id: "fallback-users", name: "Users", labelKey: "nav.users", url: "/user", icon: "Users", children: [] },
  { id: "fallback-modules", name: "Modules", labelKey: "nav.modules", url: "/module", icon: "Grid", children: [] },
  { id: "fallback-categories", name: "Categories", labelKey: "nav.categories", url: "/categories", icon: "Tag", children: [] },
  { id: "fallback-cms", name: "CMS", labelKey: "nav.cms", url: "/cms", icon: "FileText", children: [] },
  { id: "fallback-products", name: "Products", labelKey: "nav.products", url: "/products", icon: "Package", children: [] },
  { id: "fallback-rewards", name: "Rewards", labelKey: "nav.rewards", url: "/rewards", icon: "Gift", children: [] },
];

const CUSTOMER_MENU_ITEMS = [
  { id: "customer-dashboard", name: "Dashboard", labelKey: "nav.dashboard", url: "/dashboard", icon: "Home", children: [] },
  { id: "customer-purchases", name: "Purchases & Points", labelKey: "nav.purchases_points", url: "/purchases", icon: "ShoppingBag", children: [] },
  { id: "customer-rewards", name: "Rewards Catalog", labelKey: "nav.rewards_catalog", url: "/rewards", icon: "Gift", children: [] },
  { id: "customer-redemptions", name: "My Redemptions", labelKey: "nav.my_redemptions", url: "/redemptions", icon: "Award", children: [] },
  { id: "customer-guides", name: "Program Info", labelKey: "nav.program_info", url: "/guides", icon: "FileText", children: [] },
];

const resolveMenuUrl = (rawUrl, pathname) => {
  const normalized = ROUTE_ALIASES[rawUrl] || rawUrl || "/dashboard";
  return withPortalPrefix(normalized, pathname);
};

const resolveIconName = (iconName = "") => {
  if (iconNameSet.has(iconName)) return iconName;
  const normalized = String(iconName).trim().toLowerCase();
  if (ICON_ALIASES[normalized]) return ICON_ALIASES[normalized];
  const pascal = normalized
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
  return iconNameSet.has(pascal) ? pascal : "Grid";
};

const renderIcon = (iconName) => {
  const safeName = resolveIconName(iconName);
  const IconComponent = FeatherIcons[safeName] || FeatherIcons.Grid;
  return <IconComponent size={20} className="icon-dual" />;
};

const SimpleMenuItem = ({ mod, pathname, portalBase }) => {
  const { t } = useTranslation();
  const targetUrl = resolveMenuUrl(mod.url, pathname);
  const dashboardUrl = `${portalBase}/dashboard`;
  const label = mod.labelKey ? t(mod.labelKey, { defaultValue: mod.name }) : mod.name;

  return (
    <li className="nav-item">
      <NavLink
        to={targetUrl}
        end={targetUrl === dashboardUrl || targetUrl === "/"}
        onClick={closeSidebarOnMobile}
        className={({ isActive }) =>
          `nav-link menu-link d-flex align-items-center ${isActive ? "active" : ""}`
        }
      >
        {renderIcon(mod.icon)}
        <span>{label}</span>
      </NavLink>
    </li>
  );
};

const CollapsibleMenuItem = ({ mod, isOpen, onToggle, pathname }) => (
  <li className="nav-item">
    <Button
      type="button"
      variant="link"
      className={`nav-link menu-link d-flex align-items-center w-100 border-0 bg-transparent text-start text-decoration-none ${isOpen ? "" : "collapsed"}`}
      onClick={() => onToggle(mod.id)}
      aria-controls={`submenu-${mod.id}`}
      aria-expanded={isOpen}
    >
      {renderIcon(mod.icon)}
      <span className="ms-2">{mod.name}</span>
    </Button>

    <Collapse in={isOpen}>
      <div id={`submenu-${mod.id}`} className="menu-dropdown">
        <Nav className="nav-sm flex-column">
          {mod.children.map((child) => (
            <Nav.Item key={child.id}>
              <NavLink
                onClick={closeSidebarOnMobile}
                to={child.url ? resolveMenuUrl(child.url, pathname) : "#"}
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                {child.name}
              </NavLink>
            </Nav.Item>
          ))}
        </Nav>
      </div>
    </Collapse>
  </li>
);

const Sidebar = () => {
  const { pathname } = useLocation();
  const portalBase = getPortalBase(pathname);
  const { authUserRole, isAdminPortal } = useAuthContext();
  const [toggledMenu, setToggledMenu] = useState(undefined);
  const { list, loading } = useSelector((state) => state.modules);

  const menuItems = useMemo(() => {
    if (!isAdminPortal) return CUSTOMER_MENU_ITEMS;
    if (Array.isArray(list) && list.length > 0) return list;
    if (String(authUserRole).toLowerCase() === "super_admin") {
      return SUPER_ADMIN_FALLBACK_MENU;
    }
    return [];
  }, [authUserRole, isAdminPortal, list]);

  // Compute active parent menu from current route while letting explicit user clicks override it.
  const activeParentId = useMemo(() => {
    const parent = menuItems.find((mod) =>
      mod.children?.some((child) => {
        if (!child.url) return false;
        const resolvedUrl = resolveMenuUrl(child.url, pathname);
        return pathname.startsWith(resolvedUrl);
      })
    );
    return parent?.id ?? null;
  }, [menuItems, pathname]);

  // Explicit user toggle takes precedence until another toggle occurs; otherwise follow route match.
  const openMenu = toggledMenu !== undefined ? toggledMenu : activeParentId;

  const handleToggleMenu = (id) => {
    setToggledMenu(openMenu === id ? null : id);
  };

  return (
    <>
      <div className="app-menu navbar-menu sidebar">
        <div className="navbar-brand-box">
          <Link to={`${portalBase}/dashboard`} className="logo">
            <span className="logo-sm">
              <img src="/assets/images/logo-sm.png" alt="Customer Loyalty Program" height={40} />
            </span>
            <span className="logo-lg">
              <img src="/assets/images/logo-light.png" alt="Customer Loyalty Program" height={40} />
            </span>
          </Link>
        </div>

        <SimpleBar id="scrollbar" className="h-100">
          <Container fluid>
            {isAdminPortal && loading ? (
              <SidebarSkeleton count={menuItems.length || 7} />
            ) : (
              <ul className="navbar-nav nav" id="navbar-nav">
                {menuItems.map((mod) =>
                  !mod.children || mod.children.length === 0 ? (
                    <SimpleMenuItem
                      key={mod.id}
                      mod={mod}
                      pathname={pathname}
                      portalBase={portalBase}
                    />
                  ) : (
                    <CollapsibleMenuItem
                      key={mod.id}
                      mod={mod}
                      pathname={pathname}
                      isOpen={openMenu === mod.id}
                      onToggle={handleToggleMenu}
                    />
                  )
                )}
              </ul>
            )}
          </Container>
        </SimpleBar>

        <div className="sidebar-background" />
      </div>
      <div className="vertical-overlay" />
    </>
  );
};

export default Sidebar;
