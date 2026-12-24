import React from "react";
import ErrorPage from "./ErrorPage";

function Page500() {
  return (
    <ErrorPage
      code={500}
      heading="Internal Server Error!"
      message="Server Error 500. We're not exactly sure what happened, but our servers say something is wrong."
      imageSrc="/assets/images/error500.png"
      imageAlt="500"
      imageClassName="img-fluid error-500-img error-img"
    />
  );
}

export default Page500;
