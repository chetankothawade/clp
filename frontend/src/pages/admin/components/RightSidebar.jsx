import React, { useEffect, useState } from "react";
import { Button } from "react-bootstrap";

const RightSidebar = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const scrollTop =
        document.body.scrollTop || document.documentElement.scrollTop;
      setVisible(scrollTop > 100);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const toTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <Button
      type="button"
      variant="danger"
      onClick={toTop}
      aria-label="Scroll to top"
      className="btn-icon"
      id="back-to-top"
      style={{
        display: visible ? "inline-flex" : "none",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <i className="ri-arrow-up-line" aria-hidden="true" />
    </Button>
  );
};

export default React.memo(RightSidebar);
