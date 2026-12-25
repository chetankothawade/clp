import React from "react";
import { Breadcrumb, Col, Row } from "react-bootstrap";
import { Link } from "react-router-dom";

/**
 * Standardized page title header with optional subtitle, right-aligned action buttons, and breadcrumbs.
 */
const PageHeader = ({
  title,
  subtitle = null,
  breadcrumbs = [],
  actions = null,
  className = "",
}) => {
  return (
    <Row className={className}>
      <Col>
        <div className="page-title-box d-sm-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            <h4 className={subtitle ? "mb-1" : "mb-0"}>{title}</h4>
            {subtitle && <div className="text-muted small">{subtitle}</div>}
          </div>

          {actions && (
            <div className="d-flex flex-wrap align-items-center gap-2">
              {actions}
            </div>
          )}

          {breadcrumbs.length > 0 && (
            <div className="page-title-right">
              <Breadcrumb listProps={{ className: "m-0" }}>
                {breadcrumbs.map((item, index) => {
                  const isActive = item.active || !item.to || index === breadcrumbs.length - 1;
                  return isActive ? (
                    <Breadcrumb.Item key={`${item.label}-${index}`} active>
                      {item.label}
                    </Breadcrumb.Item>
                  ) : (
                    <Breadcrumb.Item
                      key={`${item.label}-${index}`}
                      linkAs={Link}
                      linkProps={{ to: item.to }}
                    >
                      {item.label}
                    </Breadcrumb.Item>
                  );
                })}
              </Breadcrumb>
            </div>
          )}
        </div>
      </Col>
    </Row>
  );
};

export default React.memo(PageHeader);
