import React from "react";

const SkeletonDetailsTable = ({ rows, fields = 8 }) => {
  const rowCount = Math.max(1, rows ?? fields);

  return (
    <div className="table-responsive" role="status" aria-busy="true" aria-label="Loading details">
      <table className="table table-bordered mb-0">
        <tbody>
          {Array.from({ length: rowCount }).map((_, i) => (
            <tr key={i}>
              <td style={{ width: "25%" }}>
                <div
                  className="skeleton"
                  style={{ width: `${100 + (i % 3) * 20}px`, height: "16px" }}
                />
              </td>
              <td>
                <div
                  className="skeleton"
                  style={{ width: `${45 + (i % 4) * 12}%`, height: "18px" }}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default SkeletonDetailsTable;
