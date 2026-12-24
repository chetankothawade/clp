import React from "react";

import AppBootstrap from "./AppBootstrap";
import LayoutShell from "./LayoutShell";

const LayoutWrapper = ({ children, loading = false }) => {
  return (
    <AppBootstrap>
      <LayoutShell loading={loading}>{children}</LayoutShell>
    </AppBootstrap>
  );
};

export default LayoutWrapper;
