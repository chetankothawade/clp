import React from "react";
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
      <div className="auth-page-content overflow-hidden p-0">
        <div className="container-fluid">
          <div className="row justify-content-center">
            <div className={code === 500 ? "col-xl-4 text-center" : "col-xl-7 col-lg-8 text-center"}>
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
                <Link to={homePath} className="btn btn-primary w-sm">
                  <i className="mdi mdi-home me-1" />
                  {t("errors.back_to_home")}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ErrorPage;
