import React from "react";
import { Card, Col, Row, Table } from "react-bootstrap";

const PurchasesSkeleton = () => {
  return (
    <div className="fade-in" role="status" aria-busy="true" aria-label="Loading purchases">
      <Row className="mb-3">
        <Col>
          <div className="page-title-box d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div>
              <div className="skeleton mb-2" style={{ width: "170px", height: "22px" }} />
              <div className="skeleton" style={{ width: "280px", height: "13px" }} />
            </div>
            <div className="d-flex align-items-center gap-2">
              <div
                className="skeleton"
                style={{ width: "155px", height: "34px", borderRadius: "6px" }}
              />
              <div
                className="skeleton"
                style={{ width: "130px", height: "32px", borderRadius: "6px" }}
              />
            </div>
          </div>
        </Col>
      </Row>

      {/* Record Purchase Form Card */}
      <Row className="g-3 mb-4">
        <Col lg={12}>
          <Card className="shadow-sm">
            <Card.Header>
              <div className="skeleton" style={{ width: "160px", height: "18px" }} />
            </Card.Header>
            <Card.Body>
              <Row className="g-3 align-items-end">
                <Col md={5}>
                  <div className="skeleton mb-2" style={{ width: "90px", height: "14px" }} />
                  <div
                    className="skeleton"
                    style={{ width: "100%", height: "38px", borderRadius: "6px" }}
                  />
                </Col>
                <Col md={2}>
                  <div className="skeleton mb-2" style={{ width: "75px", height: "14px" }} />
                  <div
                    className="skeleton"
                    style={{ width: "100%", height: "38px", borderRadius: "6px" }}
                  />
                </Col>
                <Col md={3}>
                  <div
                    className="skeleton"
                    style={{ width: "100%", height: "54px", borderRadius: "8px" }}
                  />
                </Col>
                <Col md={2}>
                  <div
                    className="skeleton"
                    style={{ width: "100%", height: "38px", borderRadius: "6px" }}
                  />
                </Col>
              </Row>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Purchase History Table Card */}
      <Card className="shadow-sm">
        <Card.Header className="d-flex justify-content-between align-items-center">
          <div className="skeleton" style={{ width: "165px", height: "18px" }} />
          <div
            className="skeleton"
            style={{ width: "200px", height: "34px", borderRadius: "6px" }}
          />
        </Card.Header>
        <Card.Body>
          <div className="table-responsive table-card">
            <Table className="align-middle mb-0">
              <thead className="table-light">
                <tr>
                  {Array.from({ length: 6 }).map((_, index) => (
                    <th key={index}>
                      <div className="skeleton" style={{ width: "65%", height: "14px" }} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 6 }).map((_, rowIndex) => (
                  <tr key={rowIndex}>
                    {Array.from({ length: 6 }).map((__, colIndex) => (
                      <td key={colIndex}>
                        <div
                          className="skeleton"
                          style={{
                            width: `${55 + ((rowIndex + colIndex) % 3) * 15}%`,
                            height: "16px",
                          }}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </Card.Body>
      </Card>
    </div>
  );
};

export default PurchasesSkeleton;
