// src/pages/admin/components/Header.jsx
import React, { useCallback } from "react";
import { Button, Dropdown } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useAuthHandlers } from "../../../redux/authHelpers";
import { useAuthContext } from "../../../redux/hooks/useAuthContext";

import authService from "../../../services/authService";
import { formatString } from "../../../utils/helpers";
import LightDark from "./LightDark";

const Header = ({ onChangeLayoutMode, layoutMode, headerClass }) => {
  const { t } = useTranslation();
  const { handleLogout } = useAuthHandlers();

  const {
    isAdminPortal,
    authType,
    authUuid,
    authUserName,
    authUserRole,
  } = useAuthContext();

  const profilePath = authUuid
    ? isAdminPortal
      ? `/admin/user/profile/${authUuid}`
      : `/profile/${authUuid}`
    : null;

  const userAvatar = "/assets/images/users/avatar.jpg";

  const onLogout = useCallback(async () => {
    try {
      const response = await authService.logout(authType);
      handleLogout(response, authType);
    } catch {
      handleLogout(null, authType);
    }
  }, [handleLogout, authType]);

  /**
   * Toggle sidebar
   */
  const toggleMenu = useCallback(() => {
    const width = document.documentElement.clientWidth;
    const layout = document.documentElement.getAttribute("data-layout");
    const sidebarSize = document.documentElement.getAttribute("data-sidebar-size");

    // Toggle hamburger icon animation
    if (width > 767) {
      document.querySelector(".hamburger-icon")?.classList.toggle("open");
    }

    // Only apply on vertical / semibox layouts
    if (layout === "vertical" || layout === "semibox") {
      if (width > 767 && width < 1025) {
        document.body.classList.remove("vertical-sidebar-enable");
        document.documentElement.setAttribute(
          "data-sidebar-size",
          sidebarSize === "sm" ? "" : "sm"
        );
      } else if (width >= 1025) {
        document.body.classList.remove("vertical-sidebar-enable");
        document.documentElement.setAttribute(
          "data-sidebar-size",
          sidebarSize === "lg" ? "sm" : "lg"
        );
      } else {
        document.body.classList.add("vertical-sidebar-enable");
        document.documentElement.setAttribute("data-sidebar-size", "lg");
      }
    }
  }, []);

  return (
    <header id="page-topbar" className={headerClass}>
      <div className="layout-width">
        <div className="navbar-header">

          {/* Sidebar Toggle */}
          <div className="d-flex">
            <Button
              size="sm"
              variant="link"
              onClick={toggleMenu}
              type="button"
              aria-label={t("header.toggle_menu")}
              className="px-3 fs-16 header-item vertical-menu-btn topnav-hamburger text-decoration-none"
              id="topnav-hamburger-icon"
            >
              <span className="hamburger-icon">
                <span />
                <span />
                <span />
              </span>
            </Button>
          </div>

          <div className="d-flex align-items-center">
            {/* Theme Toggle */}
            <LightDark
              layoutMode={layoutMode}
              onChangeLayoutMode={onChangeLayoutMode}
            />

            {/* User Dropdown */}
            <div className="dropdown ms-sm-3 header-item topbar-user" id="page-header-user-dropdown">
              <Dropdown align="end">
                <Dropdown.Toggle as="button" type="button" className="btn border-0 bg-transparent">
                  <span className="d-flex align-items-center">
                    <img
                      src={userAvatar}
                      alt="avatar"
                      className="rounded-circle header-profile-user"
                      width="38"
                      height="38"
                    />
                    <span className="text-start ms-xl-2">
                      <span className="d-xl-inline-block ms-1 fw-medium user-name-text">
                        {authUserName}
                      </span>
                      <span className="d-xl-block ms-1 fs-12 text-muted user-name-sub-text">
                        {formatString(authUserRole)}
                      </span>
                    </span>
                  </span>
                </Dropdown.Toggle>

                <Dropdown.Menu>
                  <h6 className="dropdown-header">
                    {t("header.welcome", { name: authUserName })}
                  </h6>

                  {/* Profile */}
                  {profilePath && (
                    <Dropdown.Item as={Link} to={profilePath}>
                      <i className="mdi mdi-account-circle text-muted fs-16 me-1" />
                      {t("header.profile")}
                    </Dropdown.Item>
                  )}

                  {/* Super Admin only */}
                  {isAdminPortal && authUserRole === "super_admin" && (
                    <Dropdown.Item as={Link} to="/admin/module/permission">
                      <i className="mdi mdi-shield-key text-muted fs-16 me-1" />
                      {t("header.module_permissions")}
                    </Dropdown.Item>
                  )}

                   {/* Super Admin only */}
                  {isAdminPortal && authUserRole === "super_admin" && (
                    <Dropdown.Item as={Link} to="/admin/module/permission/role">
                      <i className="mdi mdi-shield-lock text-muted fs-16 me-1" />
                      {t("header.role_module_access")}
                    </Dropdown.Item>
                  )}

                  <Dropdown.Divider />

                  {/* Logout */}
                  <Dropdown.Item as="button" onClick={onLogout}>
                    <i className="mdi mdi-logout text-muted fs-16 me-1" />
                    {t("header.logout")}
                  </Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
            </div>
          </div>

        </div>
      </div>
    </header>
  );
};

export default React.memo(Header);
