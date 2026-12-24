import React from "react";
import { Card, Col, Row } from "react-bootstrap";

const SkeletonBlock = ({ width = "100%", height = 14, className = "", style = {} }) => (
  <div
    className={`skeleton ${className}`}
    style={{ width, height, ...style }}
  />
);

const TableCardSkeleton = ({ columns = 4, rows = 4, showHeaderAction = true }) => (
  <Card className="shadow-sm h-100">
    <Card.Header className="d-flex align-items-center justify-content-between">
      <SkeletonBlock width="42%" height={18} />
      {showHeaderAction && (
        <SkeletonBlock width={72} height={28} style={{ borderRadius: "6px" }} />
      )}
    </Card.Header>
    <Card.Body className="p-0">
      <div className="table-responsive">
        <table className="table align-middle mb-0">
          <thead className="table-light">
            <tr>
              {Array.from({ length: columns }).map((_, index) => (
                <th key={index}>
                  <SkeletonBlock width="65%" height={13} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, rowIndex) => (
              <tr key={rowIndex}>
                {Array.from({ length: columns }).map((__, colIndex) => (
                  <td key={colIndex}>
                    <SkeletonBlock
                      width={`${55 + ((rowIndex + colIndex) % 3) * 15}%`}
                      height={15}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card.Body>
  </Card>
);

const DashboardSkeleton = ({ variant = "admin" }) => {
  const isCustomer = variant === "customer";
  const headerButtons = isCustomer ? 3 : 2;

  return (
    <div className="fade-in" role="status" aria-busy="true" aria-label="Loading dashboard">
      {/* Header matching page-title-box */}
      <Row className="mb-3">
        <Col>
          <div className="page-title-box d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div>
              <SkeletonBlock width={200} height={22} className="mb-2" />
              <SkeletonBlock width={280} height={13} />
            </div>

            <div className="d-flex flex-wrap align-items-center gap-2">
              {Array.from({ length: headerButtons }).map((_, index) => (
                <SkeletonBlock
                  key={index}
                  width={index === headerButtons - 1 ? 88 : 124}
                  height={31}
                  style={{ borderRadius: "6px" }}
                />
              ))}
            </div>
          </div>
        </Col>
      </Row>

      {/* 4 Metric KPI Cards */}
      <Row className="g-3 mb-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Col key={index} xs={12} sm={6} xl={3}>
            <Card className="shadow-sm h-100">
              <Card.Body className="d-flex align-items-start justify-content-between">
                <div className="flex-grow-1 pe-3">
                  <SkeletonBlock width="58%" height={12} className="mb-2" />
                  <SkeletonBlock width={56} height={28} className="mb-2" />
                  <SkeletonBlock width="78%" height={11} />
                </div>
                <SkeletonBlock
                  width={42}
                  height={42}
                  style={{ borderRadius: "10px", flexShrink: 0 }}
                />
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Primary Two-Card Row */}
      <Row className={isCustomer ? "g-3 mb-4" : "g-3"}>
        <Col xl={7}>
          <TableCardSkeleton columns={isCustomer ? 6 : 5} rows={5} />
        </Col>
        <Col xl={5}>
          <TableCardSkeleton columns={4} rows={4} />
        </Col>
      </Row>

      {/* Customer Secondary Summary Row */}
      {isCustomer && (
        <Row className="g-3">
          <Col lg={6}>
            <TableCardSkeleton columns={4} rows={3} showHeaderAction={false} />
          </Col>
          <Col lg={6}>
            <TableCardSkeleton columns={3} rows={3} showHeaderAction={false} />
          </Col>
        </Row>
      )}
    </div>
  );
};

export default DashboardSkeleton;
