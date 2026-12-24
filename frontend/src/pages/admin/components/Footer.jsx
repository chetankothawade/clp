// src/components/Footer.jsx
import React from "react";
import { useTranslation } from "react-i18next";

const Footer = () => {
  const { t } = useTranslation();
  const year = new Date().getFullYear();
  const site = import.meta.env.VITE_SITE_NAME || "Customer Loyalty Program";

  return (
    <footer className="footer">
      <div className="container-fluid">
        <div className="row align-items-center">
          <div className="col-sm-6">
            {t("footer.copyright", { year, site })}
          </div>

          <div className="col-sm-6 text-end d-none d-sm-block">
            {t("footer.developed_by", { site })}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default React.memo(Footer);

