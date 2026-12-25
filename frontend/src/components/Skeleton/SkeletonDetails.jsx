import React from "react";
import { Table } from "react-bootstrap";

const SkeletonDetailsTable = ({ rows, fields = 8 }) => {
  const rowCount = Math.max(1, rows ?? fields);

  return (
    <Table bordered responsive className="mb-0" role="status" aria-busy="true" aria-label="Loading details">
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
    </Table>
  );
};

export default SkeletonDetailsTable;
