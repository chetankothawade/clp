import React from "react";
import { Card, Col, Container, Row } from "react-bootstrap";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";

const LoyaltyHeroIllustration = ({ isAdminPortal }) => (
  <svg width="290" height="190" viewBox="0 0 290 190" aria-hidden="true">
    <rect
      x="18"
      y="18"
      width="254"
      height="154"
      rx="16"
      fill="var(--nack-white)"
      opacity="0.97"
    />
    <rect x="34" y="34" width="76" height="12" rx="6" fill="var(--nack-navy)" />
    <rect x="206" y="34" width="48" height="16" rx="8" fill="var(--nack-light-orange)" />
    <circle cx="216" cy="42" r="4" fill="var(--nack-orange)" />
    <rect x="224" y="40" width="22" height="4" rx="2" fill="var(--nack-navy)" />

    {isAdminPortal ? (
      <>
        <rect x="34" y="64" width="66" height="44" rx="8" fill="var(--nack-light-blue)" />
        <rect x="44" y="75" width="32" height="6" rx="3" fill="var(--nack-blue)" />
        <rect x="44" y="88" width="46" height="10" rx="4" fill="var(--nack-navy)" />

        <rect x="112" y="64" width="66" height="44" rx="8" fill="var(--nack-light-orange)" />
        <rect x="122" y="75" width="32" height="6" rx="3" fill="var(--nack-orange)" />
        <rect x="122" y="88" width="46" height="10" rx="4" fill="var(--nack-navy)" />

        <rect x="190" y="64" width="64" height="44" rx="8" fill="var(--nack-bg)" />
        <rect x="200" y="75" width="32" height="6" rx="3" fill="var(--nack-text-secondary)" />
        <rect x="200" y="88" width="44" height="10" rx="4" fill="var(--nack-navy)" />
      </>
    ) : (
      <>
        <rect x="34" y="64" width="142" height="10" rx="5" fill="var(--nack-border)" />
        <rect x="34" y="64" width="102" height="10" rx="5" fill="var(--nack-blue)" />
        <rect x="34" y="84" width="110" height="8" rx="4" fill="var(--nack-border)" />
        <circle cx="222" cy="86" r="24" fill="var(--nack-light-blue)" />
        <circle cx="222" cy="86" r="15" fill="var(--nack-orange)" />
        <path
          d="M216 86 L220 90 L229 81"
          stroke="var(--nack-white)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </>
    )}

    <path
      d="M38 142 Q84 118 132 136 T224 128"
      stroke="var(--nack-blue)"
      strokeWidth="3"
      strokeLinecap="round"
      fill="none"
    />
    <circle cx="240" cy="134" r="10" fill="var(--nack-orange)" />
    <path
      d="M236 134 L239 137 L245 131"
      stroke="var(--nack-white)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </svg>
);

const AuthLayout = ({
  isAdminPortal = false,
  heroTitle,
  heroSubtitle,
  title,
  subtitle,
  maxWidth = "470px",
  children,
}) => {
  const { t } = useTranslation();
  const highlights = isAdminPortal
    ? [
        { icon: "ri-shield-check-line", label: t("auth.loyalty_program") },
        { icon: "ri-store-2-line", label: t("nav.products") },
        { icon: "ri-lock-2-line", label: t("auth.admin_console") },
      ]
    : [
        { icon: "ri-coin-line", label: t("auth.success.earn_points") },
        { icon: "ri-line-chart-line", label: t("auth.success.track_balance") },
        { icon: "ri-gift-line", label: t("auth.success.redeem_rewards") },
      ];

  return (
    <div className="nack-auth-shell min-vh-100">
      <Container fluid>
        <Row className="min-vh-100">
          <Col
            md={6}
            className="d-none d-md-flex align-items-center justify-content-center p-5 text-white nack-auth-hero"
          >
            <motion.div
              className="text-center px-4 position-relative"
              style={{ maxWidth: "460px" }}
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
            >
              <div className="mb-4">
                <span className="nack-auth-badge">
                  <i className={isAdminPortal ? "ri-admin-line" : "ri-award-line"} />
                  {isAdminPortal ? t("auth.admin_console") : t("auth.loyalty_program")}
                </span>
              </div>

              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ repeat: Infinity, duration: 3.5, ease: "easeInOut" }}
              >
                <LoyaltyHeroIllustration isAdminPortal={isAdminPortal} />
              </motion.div>

              <h2 className="fw-bold mt-4 text-white">{heroTitle}</h2>
              <p className="opacity-75 mb-4">{heroSubtitle}</p>

              <div className="d-flex flex-wrap justify-content-center gap-2">
                {highlights.map((item) => (
                  <span key={item.label} className="nack-hero-pill">
                    <i className={item.icon} />
                    <span>{item.label}</span>
                  </span>
                ))}
              </div>
            </motion.div>
          </Col>

          <Col md={6} className="d-flex align-items-center justify-content-center p-3 p-sm-4">
            <motion.div
              style={{ width: "100%", maxWidth }}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
            >
              <Card className="nack-auth-card p-3 p-sm-4 rounded-4 shadow-sm">
                <Card.Body>
                  <div className="text-center mb-4">
                    <img
                      src="/assets/images/logo-light.png"
                      alt="NACK Customer Loyalty Program"
                      style={{ height: "42px" }}
                      className="mb-3"
                    />

                    <div>
                      <span
                        className={`nack-portal-pill mb-2 ${
                          isAdminPortal ? "nack-portal-pill--admin" : ""
                        }`}
                      >
                        <i
                          className={
                            isAdminPortal ? "ri-shield-user-line" : "ri-vip-crown-line"
                          }
                        />
                        {isAdminPortal ? t("auth.admin_portal") : t("auth.customer_portal")}
                      </span>
                    </div>

                    {title && <h3 className="fw-bold nack-auth-title mt-2 mb-1">{title}</h3>}
                    <div className="nack-auth-divider" />
                    {subtitle && <p className="text-muted small mb-0">{subtitle}</p>}
                  </div>

                  {children}
                </Card.Body>
              </Card>
            </motion.div>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default AuthLayout;
