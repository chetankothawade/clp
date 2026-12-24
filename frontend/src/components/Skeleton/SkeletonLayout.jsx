import React from "react";
import { Card, Row, Col } from "react-bootstrap";
import SkeletonHeader from "./SkeletonHeader";

const SkeletonLayout = ({
  children,
  headerActions = false,
  headerFilter = false,
  pageActionCount = 0,
  showSubtitle = false,
}) => {
  return (
    <div className="fade-in" role="status" aria-busy="true" aria-label="Loading content">
      <SkeletonHeader
        pageActionCount={pageActionCount}
        showSubtitle={showSubtitle}
      />

      <Card className="shadow-sm">
        {headerActions && (
          <Card.Header className="border-0">
            <Row className="g-3 align-items-center">
              <Col sm={4} md={3}>
                <div
                  className="skeleton"
                  style={{ width: "100%", height: "38px", borderRadius: "6px" }}
                />
              </Col>

              {headerFilter && (
                <Col sm={3} md={2}>
                  <div
                    className="skeleton"
                    style={{ width: "100%", height: "38px", borderRadius: "6px" }}
                  />
                </Col>
              )}

              <Col sm="auto" className="ms-auto">
                <div
                  className="skeleton ms-auto"
                  style={{ width: "128px", height: "38px", borderRadius: "6px" }}
                />
              </Col>
            </Row>
          </Card.Header>
        )}

        <Card.Body>{children}</Card.Body>
      </Card>
    </div>
  );
};

export default SkeletonLayout;
