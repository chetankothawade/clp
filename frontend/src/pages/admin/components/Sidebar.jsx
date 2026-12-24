// src/pages/admin/components/Sidebar.jsx
import React, { useMemo, useState } from "react";
import SimpleBar from "simplebar-react";
import * as FeatherIcons from "react-feather";
import { Container, Nav } from "react-bootstrap";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import SidebarSkeleton from "../../../components/Skeleton/SidebarSkeleton";
import iconNames from "../../../utils/reactFeatherIcons.json";
import { getPortalBase, withPortalPrefix } from "../../../utils/portal";

const closeSidebarOnMobile = () => {
  if (window.innerWidth < 1025) {
    document.body.classList.remove("vertical-sidebar-enable");
    document.documentElement.setAttribute("data-sidebar-size", "lg");
  }
};

const iconNameSet = new Set(iconNames);

const renderIcon = (iconName) => {
  const safeName = iconNameSet.has(iconName) ? iconName : "Grid";
  const IconComponent = FeatherIcons[safeName] || FeatherIcons.Grid;
  return <IconComponent size={20} className="icon-dual" />;
};

const SimpleMenuItem = ({ mod, pathname, portalBase }) => {
  const targetUrl = withPortalPrefix(mod.url || "/dashboard", pathname);
  const dashboardUrl = `${portalBase}/dashboard`;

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
        <span>{mod.name}</span>
      </NavLink>
    </li>
  );
};

const CollapsibleMenuItem = ({ mod, isOpen, onToggle, pathname }) => (
  <li className="nav-item">
    <button
      type="button"
      className={`nav-link menu-link d-flex align-items-center w-100 border-0 bg-transparent text-start ${isOpen ? "" : "collapsed"}`}
      onClick={() => onToggle(mod.id)}
      aria-controls={`submenu-${mod.id}`}
      aria-expanded={isOpen ? "true" : "false"}
    >
      {renderIcon(mod.icon)}
      <span className="ms-2">{mod.name}</span>
    </button>

    <div
      id={`submenu-${mod.id}`}
      className={`menu-dropdown collapse ${isOpen ? "show" : ""}`}
    >
      <Nav className="nav-sm flex-column">
        {mod.children.map((child) => (
          <Nav.Item key={child.id}>
            <NavLink
              onClick={closeSidebarOnMobile}
              to={child.url ? withPortalPrefix(child.url, pathname) : "#"}
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            >
              {child.name}
            </NavLink>
          </Nav.Item>
        ))}
      </Nav>
    </div>
  </li>
);

const Sidebar = () => {
  const { pathname } = useLocation();
  const portalBase = getPortalBase(pathname);
  const [toggledMenu, setToggledMenu] = useState(undefined);
  const { list, loading } = useSelector((state) => state.modules);

  const activeParentId = useMemo(() => {
    const parent = list.find((mod) =>
      mod.children?.some((child) => {
        if (!child.url) return false;
        const resolvedUrl = withPortalPrefix(child.url, pathname);
        return pathname.startsWith(resolvedUrl);
      })
    );
    return parent?.id ?? null;
  }, [list, pathname]);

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
            {loading ? (
              <SidebarSkeleton count={list?.length || 7} />
            ) : (
              <ul className="navbar-nav nav" id="navbar-nav">
                {list.map((mod) =>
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
