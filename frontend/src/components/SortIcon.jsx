import React from "react";

const SortIcon = ({ active, direction }) => {
  if (!active) return null;

  const iconClass = direction === "asc" ? "ri-sort-asc" : "ri-sort-desc";
  return (
    <span className="tbl-sort" aria-hidden="true">
      <i className={iconClass} />
    </span>
  );
};

export default React.memo(SortIcon);
