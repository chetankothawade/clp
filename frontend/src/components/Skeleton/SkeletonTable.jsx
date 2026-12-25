import React from "react";
import { Table } from "react-bootstrap";

const FIXED_START = [{ key: "index", width: 28 }];

const FIXED_END = [
  { key: "created_at", width: 120 },
  { key: "status", width: 72 },
  { key: "action", width: 110 },
];

const SkeletonTable = ({
  rows = 8,
  columns = null,
  columnCount = null,
  actionsCount = 3,
}) => {
  let dynamicColumns = [];

  if (Array.isArray(columns) && columns.length > 0) {
    dynamicColumns = columns;
  } else if (Number.isFinite(columnCount) && columnCount > 0) {
    dynamicColumns = Array.from({ length: columnCount }, (_, i) => ({
      key: `col_${i}`,
      width: 110 + (i % 2) * 35,
    }));
  }

  const finalColumns = [...FIXED_START, ...dynamicColumns, ...FIXED_END];

  return (
    <div className="table-responsive table-card">
      <Table className="align-middle mb-0">
        <thead className="table-light">
          <tr>
            {finalColumns.map((col, i) => (
              <th key={col.key || i}>
                <div
                  className="skeleton"
                  style={{ height: "14px", width: col.key === "index" ? "20px" : "60%" }}
                />
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {Array.from({ length: rows }).map((_, rowIndex) => (
            <tr key={rowIndex}>
              {finalColumns.map((col, colIndex) => (
                <td key={col.key || colIndex}>
                  {col.key === "action" ? (
                    <div className="d-flex gap-2">
                      {Array.from({ length: actionsCount }).map((_, i) => (
                        <div
                          key={i}
                          className="skeleton"
                          style={{
                            width: "28px",
                            height: "28px",
                            borderRadius: "6px",
                          }}
                        />
                      ))}
                    </div>
                  ) : col.key === "status" ? (
                    <div
                      className="skeleton"
                      style={{
                        width: "70px",
                        height: "22px",
                        borderRadius: "12px",
                      }}
                    />
                  ) : (
                    <div
                      className="skeleton"
                      style={{
                        width: col.width ?? 120,
                        height: "18px",
                      }}
                    />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
};

export default SkeletonTable;
