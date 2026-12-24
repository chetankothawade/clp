import React from "react";
import ErrorPage from "./ErrorPage";

function Page403() {
  return (
    <ErrorPage
      code={403}
      heading="Page 403 | Forbidden"
      message="Access Denied."
    />
  );
}

export default Page403;
