import React from "react";

const SkeletonHeader = ({
  showActions = false,
  pageActionCount = 0,
  showSubtitle = false,
}) => {
  return (
    <div className="mb-3">
      <div className="page-title-box d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div>
          <div
            className="skeleton"
            style={{ width: "180px", height: "24px", borderRadius: "6px" }}
          />
          {showSubtitle && (
            <div
              className="skeleton mt-2"
              style={{ width: "260px", height: "13px", borderRadius: "4px" }}
            />
          )}
        </div>

        {pageActionCount > 0 ? (
          <div className="d-flex flex-wrap align-items-center gap-2">
            {Array.from({ length: pageActionCount }).map((_, index) => (
              <div
                key={index}
                className="skeleton"
                style={{ width: "110px", height: "32px", borderRadius: "6px" }}
              />
            ))}
          </div>
        ) : (
          <div
            className="skeleton ms-auto"
            style={{ width: "180px", height: "14px", borderRadius: "4px" }}
          />
        )}
      </div>

      {showActions && (
        <div className="row g-3 align-items-center mt-2">
          <div className="col-sm-4 col-md-3">
            <div
              className="skeleton"
              style={{ width: "100%", height: "38px", borderRadius: "6px" }}
            />
          </div>
          <div className="col-sm-auto ms-auto">
            <div
              className="skeleton ms-auto"
              style={{ width: "120px", height: "38px", borderRadius: "6px" }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default SkeletonHeader;
