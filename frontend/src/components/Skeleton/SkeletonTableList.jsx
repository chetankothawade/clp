import React from "react";

const SkeletonTableList = ({ rows = 8, columns, cols }) => {
  const columnCount = Math.max(1, columns ?? cols ?? 6);

  return (
    <div className="table-responsive" role="status" aria-busy="true" aria-label="Loading permissions">
      <table className="table align-middle mb-0">
        <thead className="table-light">
          <tr>
            {Array.from({ length: columnCount }).map((_, i) => (
              <th key={i}>
                <div
                  className="skeleton"
                  style={{ height: "14px", width: i === 0 ? "70%" : "50%" }}
                />
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {Array.from({ length: rows }).map((_, row) => (
            <tr key={row}>
              {Array.from({ length: columnCount }).map((_, col) => (
                <td key={col}>
                  <div
                    className="skeleton"
                    style={{
                      width: col === 0 ? `${90 + (row % 3) * 20}px` : "22px",
                      height: col === 0 ? "18px" : "22px",
                      borderRadius: col === 0 ? "4px" : "6px",
                      margin: col === 0 ? 0 : "0 auto",
                    }}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default SkeletonTableList;
