import React from "react";

const layoutModeTypes = {
  LIGHTMODE: "light",
  DARKMODE: "dark",
};

const LightDark = ({ layoutMode, onChangeLayoutMode }) => {
  const isDark = layoutMode === layoutModeTypes.DARKMODE;
  const nextMode = isDark ? layoutModeTypes.LIGHTMODE : layoutModeTypes.DARKMODE;

  return (
    <div className="ms-1 header-item d-none d-sm-flex">
      <button
        type="button"
        onClick={() => onChangeLayoutMode(nextMode)}
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        className="btn btn-icon btn-topbar btn-ghost-secondary rounded-circle light-dark-mode"
      >
        <i className={`bx ${isDark ? "bx-sun" : "bx-moon"} fs-22`} />
      </button>
    </div>
  );
};

export default LightDark;
