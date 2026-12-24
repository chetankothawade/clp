import React from "react";
import { useTranslation } from "react-i18next";
import ErrorPage from "./ErrorPage";

function Page404() {
  const { t } = useTranslation();
  return (
    <ErrorPage
      code={404}
      heading={t("errors.404_heading")}
      message={t("errors.404_message")}
      imageSrc="/assets/images/error400-cover.png"
      imageAlt={t("errors.404_heading")}
    />
  );
}

export default Page404;
