import React from "react";

const SkeletonDropdown = () => {
  return (
    <div
      className="skeleton"
      role="status"
      aria-busy="true"
      aria-label="Loading users"
      style={{
        width: "100%",
        height: "38px",
        borderRadius: "6px",
      }}
    />
  );
};

export default SkeletonDropdown;
