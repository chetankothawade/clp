import React from "react";
import { Card, Col, Row } from "react-bootstrap";

const Skeleton = ({
  height = 20,
  width = "100%",
  className = "",
  rounded = true,
  style = {},
}) => (
  <div
    className={`skeleton ${rounded ? "rounded" : ""} ${className}`}
    style={{
      height,
      width,
      opacity: 0.85,
      ...style,
    }}
  />
);

const SectionTitle = ({ titleWidth = "36%", textWidth = "58%", actionWidth }) => (
  <div className="d-flex justify-content-between align-items-start mb-3">
    <div className="w-100">
      <Skeleton height={18} width={titleWidth} className="mb-2" />
      <Skeleton height={10} width={textWidth} className="mb-0" />
    </div>
    {actionWidth && (
      <Skeleton height={26} width={actionWidth} className="flex-shrink-0 ms-3 mb-0" />
    )}
  </div>
);

const TableHeader = ({ columns }) => (
  <div className="d-flex align-items-center gap-3 bg-light px-3 py-3 mb-2">
    {columns.map((width, index) => (
      <Skeleton key={index} height={12} width={width} className="mb-0" />
    ))}
  </div>
);

const DashboardSkeleton = () => (
  <>
    <Row>
      <Col>
        <div className="page-title-box d-flex align-items-center justify-content-between">
          <div className="w-100">
            <Skeleton height={16} width={120} className="mb-2" />
            <Skeleton height={11} width="42%" className="mb-0" />
          </div>
          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            <Skeleton height={32} width={140} className="mb-0" />
            <Skeleton height={32} width={94} className="mb-0" />
          </div>
        </div>
      </Col>
    </Row>

    <Row className="g-3 mb-3">
      {Array.from({ length: 8 }).map((_, index) => (
        <Col xl={3} md={6} key={index}>
          <Card className="shadow-sm mb-0">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-start">
                <div className="w-100 pe-3">
                  <Skeleton height={14} width="56%" className="mb-3" />
                  <Skeleton height={28} width={46} className="mb-2" />
                  <Skeleton height={11} width="72%" className="mb-0" />
                </div>
                <Skeleton
                  height={48}
                  width={48}
                  className="flex-shrink-0 mb-0"
                  style={{ borderRadius: 4 }}
                />
              </div>
            </Card.Body>
          </Card>
        </Col>
      ))}
    </Row>

    <Row className="g-3 mb-3">
      <Col xl={5}>
        <Card className="shadow-sm h-100">
          <Card.Body>
            <SectionTitle titleWidth="34%" textWidth="62%" actionWidth={54} />
            {["2%", "0%", "5%", "48%", "45%"].map((width, index) => (
              <div key={index} className="mb-3">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <Skeleton height={13} width={index === 1 ? "22%" : "18%"} className="mb-0" />
                  <Skeleton height={11} width="27%" className="mb-0" />
                </div>
                <Skeleton height={14} width="100%" className="mb-0" style={{ borderRadius: 8 }} />
                <Skeleton
                  height={4}
                  width={width}
                  className="mb-0"
                  style={{
                    marginTop: -9,
                    marginLeft: 4,
                    minWidth: index < 2 ? 8 : undefined,
                    borderRadius: 8,
                  }}
                />
              </div>
            ))}
          </Card.Body>
        </Card>
      </Col>

      <Col xl={4}>
        <Card className="shadow-sm h-100">
          <Card.Body>
            <SectionTitle titleWidth="52%" textWidth="78%" />
            <TableHeader columns={["30%", "14%", "16%", "18%"]} />
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="d-flex align-items-center gap-3 px-3 py-3 border-bottom">
                <Skeleton height={13} width="30%" className="mb-0" />
                <Skeleton height={13} width="14%" className="mb-0" />
                <Skeleton height={13} width="16%" className="mb-0" />
                <Skeleton height={13} width="18%" className="mb-0" />
              </div>
            ))}
          </Card.Body>
        </Card>
      </Col>

      <Col xl={3}>
        <Card className="shadow-sm h-100">
          <Card.Body>
            <SectionTitle titleWidth="68%" textWidth="76%" />
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="d-flex justify-content-between align-items-center mb-3">
                <Skeleton height={13} width={index < 2 ? "48%" : "58%"} className="mb-0" />
                <Skeleton height={20} width={index < 2 || index === 5 ? 28 : 18} className="mb-0" />
              </div>
            ))}
          </Card.Body>
        </Card>
      </Col>
    </Row>

    <Row className="g-3 mb-3">
      <Col xl={4}>
        <Card className="shadow-sm h-100">
          <Card.Body>
            <SectionTitle titleWidth="42%" textWidth="74%" actionWidth={96} />
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="py-2 border-bottom">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <div className="d-flex align-items-center gap-2">
                    <Skeleton height={20} width={index === 3 ? 150 : 128} className="mb-0" />
                    <Skeleton height={12} width={34} className="mb-0" />
                  </div>
                  <Skeleton height={11} width={62} className="mb-0" />
                </div>
                <Skeleton height={11} width="88%" className="mb-2" />
                <Skeleton height={11} width={index > 2 ? "68%" : "52%"} className="mb-0" />
              </div>
            ))}
          </Card.Body>
        </Card>
      </Col>

      <Col xl={8}>
        <Card className="shadow-sm h-100">
          <Card.Body>
            <SectionTitle titleWidth="32%" textWidth="48%" actionWidth={112} />
            <TableHeader columns={["22%", "18%", "10%", "20%", "10%", "16%"]} />
            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="d-flex align-items-start gap-3 px-3 py-4 border-bottom">
                <Skeleton height={14} width="22%" className="mt-2 mb-0" />
                <div style={{ width: "18%" }}>
                  <Skeleton height={13} width="82%" className="mb-2" />
                  <Skeleton height={10} width="92%" className="mb-0" />
                </div>
                <Skeleton height={20} width="10%" className="mt-2 mb-0" />
                <div style={{ width: "20%" }}>
                  <Skeleton height={18} width={42} className="mb-2" />
                  <Skeleton height={12} width="86%" className="mb-2" />
                  <Skeleton height={10} width="54%" className="mb-0" />
                </div>
                <Skeleton height={20} width="10%" className="mt-2 mb-0" />
                <div style={{ width: "16%" }}>
                  <Skeleton height={11} width="100%" className="mb-2" />
                  <Skeleton height={11} width="58%" className="mb-0" />
                </div>
              </div>
            ))}
            <Skeleton height={160} width="100%" className="mt-3 mb-0" style={{ opacity: 0.35 }} />
          </Card.Body>
        </Card>
      </Col>
    </Row>

    <Row className="g-3">
      <Col xl={12}>
        <Card className="shadow-sm">
          <Card.Body>
            <SectionTitle titleWidth="18%" textWidth="36%" actionWidth={116} />
            <TableHeader columns={["16%", "8%", "8%", "8%", "8%", "12%", "8%", "8%", "14%", "6%"]} />
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="d-flex align-items-center gap-3 px-3 py-3 border-bottom">
                <Skeleton height={14} width="16%" className="mb-0" />
                <Skeleton height={20} width="8%" className="mb-0" />
                <Skeleton height={13} width="8%" className="mb-0" />
                <Skeleton height={13} width="8%" className="mb-0" />
                <Skeleton height={13} width="8%" className="mb-0" />
                <Skeleton height={13} width="12%" className="mb-0" />
                <Skeleton height={13} width="8%" className="mb-0" />
                <Skeleton height={13} width="8%" className="mb-0" />
                <Skeleton height={13} width="14%" className="mb-0" />
                <Skeleton height={28} width="6%" className="mb-0" />
              </div>
            ))}
          </Card.Body>
        </Card>
      </Col>
    </Row>
  </>
);

export default DashboardSkeleton;
