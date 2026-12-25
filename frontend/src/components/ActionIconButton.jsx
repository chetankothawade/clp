import React from "react";
import { Button, OverlayTrigger, Tooltip } from "react-bootstrap";
import { Link } from "react-router-dom";

/**
 * Accessible compact icon button with an optional tooltip and automatic Router `<Link>` support via `to`.
 */
const ActionIconButton = ({
  tooltip,
  icon,
  variant = "light",
  className = "",
  onClick,
  to,
  ariaLabel,
  size = "sm",
  placement = "top",
  disabled = false,
}) => {
  const buttonProps = to ? { as: Link, to } : { type: "button", onClick };

  const button = (
    <Button
      size={size}
      variant={variant}
      className={className}
      disabled={disabled}
      aria-label={ariaLabel || tooltip}
      {...buttonProps}
    >
      <i className={icon} aria-hidden="true" />
    </Button>
  );

  if (!tooltip) {
    return button;
  }

  return (
    <OverlayTrigger placement={placement} overlay={<Tooltip>{tooltip}</Tooltip>}>
      {button}
    </OverlayTrigger>
  );
};

export default React.memo(ActionIconButton);
