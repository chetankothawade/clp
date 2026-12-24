import React from "react";
import ReactPaginate from "react-paginate";
import { useTranslation } from "react-i18next";

const PaginateComponent =
  typeof ReactPaginate === "function" ? ReactPaginate : ReactPaginate?.default;

/**
 * Reusable Pagination component
 * @param {number} totalPages - total number of pages
 * @param {number} page - current page (1-based)
 * @param {function} handlePageClick - callback from hook
 */
function Pagination({ totalPages, page, handlePageClick }) {
  const { t } = useTranslation();
  if (totalPages <= 1 || !PaginateComponent) return null;

  return (
    <PaginateComponent
      previousLabel={t("pagination.previous")}
      nextLabel={t("pagination.next")}
      breakLabel={"..."}
      pageCount={totalPages}
      marginPagesDisplayed={2}
      pageRangeDisplayed={3}
      onPageChange={handlePageClick}
      containerClassName={"pagination justify-content-center mt-3"}
      pageClassName={"page-item"}
      pageLinkClassName={"page-link"}
      previousClassName={"page-item"}
      previousLinkClassName={"page-link"}
      nextClassName={"page-item"}
      nextLinkClassName={"page-link"}
      breakClassName={"page-item"}
      breakLinkClassName={"page-link"}
      activeClassName={"active"}
      forcePage={page - 1}
    />
  );
}

export default React.memo(Pagination);
