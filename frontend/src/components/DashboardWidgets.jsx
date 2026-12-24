import React from "react";
import { Card } from "react-bootstrap";
import { Link } from "react-router-dom";
import CountUp from "react-countup";

const ResolvedCountUp = typeof CountUp === "function" ? CountUp : CountUp?.default;

export const StatCount = React.memo(({ value }) => {
  const numericValue = Number(value) || 0;
  if (!ResolvedCountUp) {
    return <span>{numericValue}</span>;
  }
  return <ResolvedCountUp start={0} end={numericValue} duration={1.1} />;
});

StatCount.displayName = "StatCount";

export const MetricCard = React.memo(({ label, value, hint, variant = "primary", icon, to }) => (
  <Card className="shadow-sm card-animate mb-0 h-100">
    <Card.Body>
      <div className="d-flex justify-content-between align-items-start">
        <div>
          <Card.Title className="text-uppercase fw-medium text-muted mb-0 fs-13">
            {label}
          </Card.Title>
          <h3 className="mb-1 mt-2">
            <StatCount value={value} />
          </h3>
          <div className="small text-muted">{hint}</div>
        </div>

        <div className="avatar-sm flex-shrink-0">
          <span className="avatar-title bg-light rounded fs-3">
            <i className={`${icon} text-${variant}`} />
          </span>
        </div>
      </div>

      {to && (
        <div className="mt-3 pt-2 border-top">
          <Link to={to} className="text-decoration-none small fw-medium">
            Manage <i className="ri-arrow-right-line align-bottom" />
          </Link>
        </div>
      )}
    </Card.Body>
  </Card>
));

MetricCard.displayName = "MetricCard";
