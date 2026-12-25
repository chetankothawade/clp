import React from "react";
import { Badge } from "react-bootstrap";

const TONE_CLASS_MAP = {
  primary: "badge-soft-primary",
  secondary: "badge-soft-secondary",
  success: "badge-soft-success",
  danger: "badge-soft-danger",
  warning: "badge-soft-warning",
  info: "badge-soft-info",
};

/**
 * Unified NACK soft-pill badge mapping statuses (`active`, `completed`, `inactive`) to theme tokens.
 */
const StatusBadge = ({
  status,
  label,
  tone,
  uppercase = true,
  className = "",
}) => {
  const normalized = String(status || "").toLowerCase();
  const resolvedTone =
    tone ||
    (normalized === "active" || normalized === "completed" ? "primary" : "secondary");
  const toneClass = TONE_CLASS_MAP[resolvedTone] || TONE_CLASS_MAP.secondary;

  return (
    <Badge
      bg=""
      className={`${uppercase ? "text-uppercase" : ""} ${toneClass} ${className}`.trim()}
    >
      {label ?? status}
    </Badge>
  );
};

export default React.memo(StatusBadge);
