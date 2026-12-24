import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "react-bootstrap";
import { useTranslation } from "react-i18next";

import AuthLayout from "./components/AuthLayout";
import { getPortalBase, isAdminPath } from "../../../utils/portal";

const REDIRECT_SECONDS = 5;

const RegisterSuccess = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname, state } = useLocation();
  const isAdminPortal = isAdminPath(pathname);
  const portalBase = getPortalBase(pathname);
  const memberName = state?.name;

  const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS);

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    const timer = setTimeout(() => {
      navigate(`${portalBase}/login`, { replace: true });
    }, REDIRECT_SECONDS * 1000);

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [navigate, portalBase]);

  return (
    <AuthLayout
      isAdminPortal={isAdminPortal}
      heroTitle={t("auth.success.hero_title")}
      heroSubtitle={t("auth.success.hero_subtitle")}
    >
      <div className="text-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.45 }}
          className="d-flex justify-content-center mb-3"
        >
          <div className="nack-success-badge">
            <i className="ri-checkbox-circle-fill nack-success-icon" />
          </div>
        </motion.div>

        <h3 className="fw-bold text-success mb-2">
          {memberName
            ? t("auth.success.welcome_user", { name: memberName })
            : t("auth.success.title")}
        </h3>

        <p className="text-muted mb-4">{t("auth.success.description")}</p>

        <div className="row g-2 mb-4 text-start small">
          <div className="col-4">
            <div className="p-2 rounded-3 bg-light text-center h-100">
              <i className="ri-shopping-bag-3-line text-primary fs-5 d-block mb-1" />
              <span className="fw-medium">{t("auth.success.earn_points")}</span>
            </div>
          </div>
          <div className="col-4">
            <div className="p-2 rounded-3 bg-light text-center h-100">
              <i className="ri-coin-line text-warning fs-5 d-block mb-1" />
              <span className="fw-medium">{t("auth.success.track_balance")}</span>
            </div>
          </div>
          <div className="col-4">
            <div className="p-2 rounded-3 bg-light text-center h-100">
              <i className="ri-gift-line text-success fs-5 d-block mb-1" />
              <span className="fw-medium">{t("auth.success.redeem_rewards")}</span>
            </div>
          </div>
        </div>

        <div className="d-grid">
          <Button
            size="lg"
            className="rounded-3 nack-btn-brand"
            onClick={() => navigate(`${portalBase}/login`, { replace: true })}
          >
            {t("auth.success.signin_countdown", { seconds: secondsLeft })}
          </Button>
        </div>
      </div>
    </AuthLayout>
  );
};

export default RegisterSuccess;
