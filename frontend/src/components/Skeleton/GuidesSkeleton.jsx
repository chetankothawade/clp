import React from "react";
import { Card, Col, ListGroup, Row } from "react-bootstrap";

export const GuidesArticleSkeleton = () => (
  <div role="status" aria-busy="true" aria-label="Loading guide content">
    <div className="d-flex justify-content-between align-items-center pb-2 mb-3 border-bottom">
      <div className="skeleton" style={{ width: "45%", height: "20px" }} />
      <div className="skeleton" style={{ width: "120px", height: "13px" }} />
    </div>
    <div className="skeleton mb-2" style={{ width: "100%", height: "14px" }} />
    <div className="skeleton mb-2" style={{ width: "94%", height: "14px" }} />
    <div className="skeleton mb-4" style={{ width: "80%", height: "14px" }} />
    <div className="skeleton mb-2" style={{ width: "98%", height: "14px" }} />
    <div className="skeleton mb-2" style={{ width: "90%", height: "14px" }} />
    <div className="skeleton" style={{ width: "68%", height: "14px" }} />
  </div>
);

const GuidesSkeleton = () => {
  return (
    <div className="fade-in" role="status" aria-busy="true" aria-label="Loading guides">
      <Row className="mb-3">
        <Col>
          <div className="page-title-box">
            <div className="skeleton mb-2" style={{ width: "180px", height: "22px" }} />
            <div className="skeleton" style={{ width: "260px", height: "13px" }} />
          </div>
        </Col>
      </Row>

      <Row className="g-3">
        <Col md={4} lg={3}>
          <Card className="shadow-sm">
            <Card.Header>
              <div className="skeleton" style={{ width: "90px", height: "16px" }} />
            </Card.Header>
            <ListGroup variant="flush">
              {Array.from({ length: 5 }).map((_, index) => (
                <ListGroup.Item key={index}>
                  <div
                    className="skeleton"
                    style={{ width: `${65 + (index % 3) * 10}%`, height: "16px" }}
                  />
                </ListGroup.Item>
              ))}
            </ListGroup>
          </Card>
        </Col>

        <Col md={8} lg={9}>
          <Card className="shadow-sm h-100">
            <Card.Body>
              <GuidesArticleSkeleton />
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default GuidesSkeleton;
