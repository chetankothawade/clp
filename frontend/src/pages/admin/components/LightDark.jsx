import React from "react";
import { Button } from "react-bootstrap";

const layoutModeTypes = {
  LIGHTMODE: "light",
  DARKMODE: "dark",
};

const LightDark = ({ layoutMode, onChangeLayoutMode }) => {
  const isDark = layoutMode === layoutModeTypes.DARKMODE;
  const nextMode = isDark ? layoutModeTypes.LIGHTMODE : layoutModeTypes.DARKMODE;

  return (
    <div className="ms-1 header-item d-none d-sm-flex">
      <Button
        type="button"
        variant="link"
        onClick={() => onChangeLayoutMode(nextMode)}
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        className="btn-icon btn-topbar btn-ghost-secondary rounded-circle light-dark-mode text-decoration-none"
      >
        <i className={`bx ${isDark ? "bx-sun" : "bx-moon"} fs-22`} aria-hidden="true" />
      </Button>
    </div>
  );
};

export default LightDark;
