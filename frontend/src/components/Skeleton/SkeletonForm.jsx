import React from "react";

const SkeletonForm = ({ fields = 5 }) => {
  return (
    <div className="p-2" role="status" aria-busy="true" aria-label="Loading form">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="mb-4">
          <div
            className="skeleton mb-2"
            style={{ width: `${130 + (i % 3) * 25}px`, height: "15px", borderRadius: "4px" }}
          />
          <div
            className="skeleton"
            style={{ width: "100%", height: "38px", borderRadius: "6px" }}
          />
        </div>
      ))}

      <div className="d-flex justify-content-end mt-4 gap-2">
        <div
          className="skeleton"
          style={{ width: "110px", height: "38px", borderRadius: "6px" }}
        />
        <div
          className="skeleton"
          style={{ width: "110px", height: "38px", borderRadius: "6px" }}
        />
      </div>
    </div>
  );
};

export default SkeletonForm;
