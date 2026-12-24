import React from "react";
import { useTranslation } from "react-i18next";
import ErrorPage from "./ErrorPage";

function Page500() {
  const { t } = useTranslation();
  return (
    <ErrorPage
      code={500}
      heading={t("errors.500_heading")}
      message={t("errors.500_message")}
      imageSrc="/assets/images/error500.png"
      imageAlt="500"
      imageClassName="img-fluid error-500-img error-img"
    />
  );
}

export default Page500;
