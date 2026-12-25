import { createElement, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useDebounce } from "use-debounce";
import SortIcon from "../components/SortIcon";

/**
 * URL-synchronized table query state hook (single source of truth in searchParams).
 */
export const useTableQueryState = ({
  defaultSortField = "id",
  defaultSortOrder = "desc",
  debounceMs = 800,
} = {}) => {
  const [searchParams, setSearchParams] = useSearchParams();

  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const urlSearch = searchParams.get("search") || "";
  const sortedField = searchParams.get("sortedField") || defaultSortField;
  const sortedBy = searchParams.get("sortedBy") || defaultSortOrder;

  // Pair local search input with its source urlSearch so browser back/forward resets the draft without extra effects.
  const [searchDraft, setSearchDraft] = useState({
    value: urlSearch,
    forUrl: urlSearch,
  });

  const search = searchDraft.forUrl === urlSearch ? searchDraft.value : urlSearch;
  const setSearch = useCallback(
    (nextValue) => {
      setSearchDraft({ value: nextValue, forUrl: urlSearch });
    },
    [urlSearch]
  );

  const [debouncedSearch] = useDebounce(search, debounceMs);

  const updateQueryParams = useCallback(
    (patch) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(patch).forEach(([key, value]) => {
            if (value === undefined || value === null || value === "") {
              next.delete(key);
            } else {
              next.set(key, String(value));
            }
          });
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  useEffect(() => {
    if (debouncedSearch !== urlSearch) {
      updateQueryParams({ search: debouncedSearch, page: 1 });
    }
  }, [debouncedSearch, urlSearch, updateQueryParams]);

  const setPage = useCallback(
    (nextPage) => {
      updateQueryParams({ page: Math.max(1, Number(nextPage) || 1) });
    },
    [updateQueryParams]
  );

  // React-paginate uses 0-based page indexes while query params store 1-based page numbers.
  const handlePageClick = useCallback(
    (event) => {
      setPage(event.selected + 1);
    },
    [setPage]
  );

  const handleSortByColumn = useCallback(
    (column) => {
      const nextOrder =
        sortedField === column && sortedBy === "asc" ? "desc" : "asc";
      updateQueryParams({
        sortedField: column,
        sortedBy: nextOrder,
        page: 1,
      });
    },
    [sortedField, sortedBy, updateQueryParams]
  );

  const renderSortingIcon = useCallback(
    (fieldName) =>
      createElement(SortIcon, {
        active: sortedField === fieldName,
        direction: sortedBy,
      }),
    [sortedField, sortedBy]
  );

  return {
    page,
    search,
    setSearch,
    debouncedSearch: urlSearch,
    sortedField,
    sortedBy,
    setPage,
    handlePageClick,
    handleSortByColumn,
    renderSortingIcon,
  };
};

export default useTableQueryState;
