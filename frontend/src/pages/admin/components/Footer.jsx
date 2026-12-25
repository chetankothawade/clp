// src/pages/admin/components/Footer.jsx
import React from "react";
import { Col, Container, Row } from "react-bootstrap";
import { useTranslation } from "react-i18next";

const Footer = () => {
  const { t } = useTranslation();
  const year = new Date().getFullYear();
  const site = import.meta.env.VITE_SITE_NAME || "Customer Loyalty Program";

  return (
    <footer className="footer">
      <Container fluid>
        <Row className="align-items-center">
          <Col sm={6}>{t("footer.copyright", { year, site })}</Col>

          <Col sm={6} className="text-end d-none d-sm-block">
            {t("footer.developed_by", { site })}
          </Col>
        </Row>
      </Container>
    </footer>
  );
};

export default React.memo(Footer);
