import React, { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

import Header from "./Header";
import Sidebar from "./Sidebar";
import Footer from "./Footer";
import Loader from "../../../components/Loader";
import RightSidebar from "./RightSidebar";

const layoutModeTypes = {
  LIGHTMODE: "light",
  DARKMODE: "dark",
};

/**
 * Core authenticated layout shell managing mobile drawer dismissal, scroll shadow, and theme mode.
 */
const LayoutShell = ({ children, loading = false }) => {
  const [headerClass, setHeaderClass] = useState("");
  const [layoutMode, setLayoutMode] = useState(
    () => sessionStorage.getItem("data-layout-mode") || layoutModeTypes.LIGHTMODE
  );
  const location = useLocation();

  const handleOutsideClick = useCallback((event) => {
    const sidebar = document.querySelector(".app-menu");
    const hamburger = document.querySelector("#topnav-hamburger-icon");
    const sidebarOpen = document.body.classList.contains("vertical-sidebar-enable");

    if (!sidebarOpen) return;

    const insideSidebar = sidebar?.contains(event.target);
    const clickedHamburger = hamburger?.contains(event.target);

    if (!insideSidebar && !clickedHamburger) {
      document.body.classList.remove("vertical-sidebar-enable");
    }
  }, []);

  useEffect(() => {
    document.addEventListener("click", handleOutsideClick);
    return () => document.removeEventListener("click", handleOutsideClick);
  }, [handleOutsideClick]);

  useEffect(() => {
    // Throttle scroll shadow updates to animation frames to avoid layout thrashing during fast scrolling.
    let rafId = null;

    const scrollNavigation = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const scrollTop = document.documentElement.scrollTop;
        setHeaderClass(scrollTop > 50 ? "topbar-shadow" : "");
      });
    };

    window.addEventListener("scroll", scrollNavigation, { capture: true, passive: true });
    return () => {
      window.removeEventListener("scroll", scrollNavigation, { capture: true });
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute("data-layout-mode", layoutMode);
    sessionStorage.setItem("data-layout-mode", layoutMode);
  }, [layoutMode]);

  useEffect(() => {
    if (window.innerWidth < 1025) {
      document.body.classList.remove("vertical-sidebar-enable");
    }
  }, [location.pathname]);

  return (
    <>
      <div id="layout-wrapper">
        <Header
          headerClass={headerClass}
          layoutMode={layoutMode}
          onChangeLayoutMode={setLayoutMode}
        />

        <Sidebar />

        <div className="main-content">
          <div className="page-content">
            <div className="container-fluid">
              {loading ? <Loader /> : children}
            </div>
          </div>

          <Footer />
        </div>
      </div>

      <RightSidebar />
    </>
  );
};

export default LayoutShell;
