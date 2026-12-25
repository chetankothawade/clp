import React from "react";
import { Button, Col, Container, Row } from "react-bootstrap";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getPortalBase } from "../../../utils/portal";

function ErrorPage({
  code,
  heading,
  message,
  imageSrc,
  imageAlt,
  imageClassName = "img-fluid",
}) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const homePath = `${getPortalBase(pathname)}/dashboard`;

  return (
    <div className="auth-page-wrapper py-5 d-flex justify-content-center align-items-center min-vh-100">
      <div className="auth-page-content overflow-hidden p-0 w-100">
        <Container fluid>
          <Row className="justify-content-center">
            <Col xl={code === 500 ? 4 : 7} lg={code === 500 ? undefined : 8} className="text-center">
              {imageSrc && (
                <div className={code === 500 ? "error-500 position-relative" : undefined}>
                  <img src={imageSrc} alt={imageAlt || String(code)} className={imageClassName} />
                  {code === 500 && <h1 className="title text-primary">500</h1>}
                </div>
              )}
              <div className="mt-3">
                {code === 500 ? (
                  <>
                    <h4>{heading}</h4>
                    <p className="text-muted w-75 mx-auto">{message}</p>
                  </>
                ) : (
                  <>
                    <h3 className="text-uppercase">{heading}</h3>
                    <p className="text-muted mb-4">{message}</p>
                  </>
                )}
                <Button as={Link} to={homePath} variant="primary" className="w-sm">
                  <i className="mdi mdi-home me-1" aria-hidden="true" />
                  {t("errors.back_to_home")}
                </Button>
              </div>
            </Col>
          </Row>
        </Container>
      </div>
    </div>
  );
}

export default ErrorPage;
