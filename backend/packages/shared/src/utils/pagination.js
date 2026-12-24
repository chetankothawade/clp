const SAFE_SORT_FIELD_REGEX = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

export const getPaginationParams = (query = {}, defaults = {}) => {
  const defaultPage = defaults.page || 1;
  const defaultLimit = defaults.limit || 10;
  const defaultSortField = defaults.sortedField || "createdAt";
  const defaultSortOrder = defaults.sortedBy || "DESC";
  const allowedSortFields = defaults.allowedSortFields ? new Set(defaults.allowedSortFields) : null;

  const parsedPage = Number.parseInt(query.page, 10);
  const parsedLimit = Number.parseInt(query.limit, 10);
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? Math.min(parsedPage, 100000) : defaultPage;
  const limit = Number.isInteger(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 100) : defaultLimit;
  const offset = (page - 1) * limit;

  const requestedSortField = typeof query.sortedField === "string" ? query.sortedField.trim() : "";
  const isSafeSortField =
    Boolean(requestedSortField) &&
    SAFE_SORT_FIELD_REGEX.test(requestedSortField) &&
    (!allowedSortFields || allowedSortFields.has(requestedSortField));
  const sortedField = isSafeSortField ? requestedSortField : defaultSortField;
  const sortedBy = query.sortedBy?.toUpperCase() === "ASC" ? "ASC" : defaultSortOrder;

  return { page, limit, offset, sortedField, sortedBy };
};

export const buildPaginationMeta = (total, page, limit) => {
  const totalPages = Math.ceil(total / limit);
  return {
    total,
    perPage: limit,
    currentPage: page,
    totalPages,
    nextPage: page < totalPages ? page + 1 : null,
    prevPage: page > 1 ? page - 1 : null,
  };
};
