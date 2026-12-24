import React from "react";
import { Card, Col, Row } from "react-bootstrap";

const RewardsCatalogSkeleton = ({ count = 6 }) => {
  return (
    <div className="fade-in" role="status" aria-busy="true" aria-label="Loading rewards">
      <Row className="mb-3">
        <Col>
          <div className="page-title-box d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div>
              <div className="skeleton mb-2" style={{ width: "175px", height: "22px" }} />
              <div className="skeleton" style={{ width: "260px", height: "13px" }} />
            </div>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <div
                className="skeleton"
                style={{ width: "155px", height: "34px", borderRadius: "6px" }}
              />
              <div
                className="skeleton"
                style={{ width: "135px", height: "32px", borderRadius: "6px" }}
              />
            </div>
          </div>
        </Col>
      </Row>

      <Row className="mb-3">
        <Col sm={6} md={4}>
          <div
            className="skeleton"
            style={{ width: "100%", height: "38px", borderRadius: "6px" }}
          />
        </Col>
      </Row>

      <Row className="g-3">
        {Array.from({ length: count }).map((_, index) => (
          <Col key={index} xs={12} md={6} xl={4}>
            <Card className="shadow-sm h-100 d-flex flex-column">
              <Card.Body className="d-flex flex-column">
                <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                  <div
                    className="skeleton"
                    style={{ width: "74px", height: "22px", borderRadius: "10px" }}
                  />
                  <div
                    className="skeleton"
                    style={{ width: "68px", height: "22px", borderRadius: "10px" }}
                  />
                </div>

                <div className="skeleton mb-2" style={{ width: "70%", height: "20px" }} />
                <div className="skeleton mb-2" style={{ width: "100%", height: "13px" }} />
                <div className="skeleton mb-4" style={{ width: "82%", height: "13px" }} />

                <div className="d-flex justify-content-between mb-3 pt-2 border-top mt-auto">
                  <div className="skeleton" style={{ width: "72px", height: "13px" }} />
                  <div className="skeleton" style={{ width: "92px", height: "13px" }} />
                </div>

                <div
                  className="skeleton"
                  style={{ width: "100%", height: "38px", borderRadius: "6px" }}
                />
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  );
};

export default RewardsCatalogSkeleton;
