import React from "react";
import { useTranslation } from "react-i18next";
import ErrorPage from "./ErrorPage";

function Page403() {
  const { t } = useTranslation();
  return (
    <ErrorPage
      code={403}
      heading={t("errors.403_heading")}
      message={t("errors.403_message")}
    />
  );
}

export default Page403;
