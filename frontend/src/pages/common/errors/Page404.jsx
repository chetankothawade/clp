import React from "react";
import ErrorPage from "./ErrorPage";

function Page404() {
  return (
    <ErrorPage
      code={404}
      heading="Sorry, Page not Found"
      message="The page you are looking for is not available!"
      imageSrc="/assets/images/error400-cover.png"
      imageAlt="Page not found"
    />
  );
}

export default Page404;
