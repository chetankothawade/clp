/**
 * Normalized API response and error helpers matching backend @loyalty/shared envelope.
 */

/** Normalizes `success` (current) and `status` (legacy) API response envelopes. */
export const isApiSuccess = (response) => {
  const payload = response?.data;
  if (!payload || typeof payload !== "object") return false;
  if (typeof payload.success === "boolean") return payload.success;
  if (typeof payload.status === "boolean") return payload.status;
  return response.status >= 200 && response.status < 300;
};

export const extractPagination = (responseData = {}) => {
  const pag = responseData?.data?.pagination || responseData?.pagination || {};
  return {
    perPage: pag.limit ?? pag.perPage ?? 10,
    currentPage: pag.page ?? pag.currentPage ?? 1,
    totalPages: pag.totalPages ?? pag.lastPage ?? 1,
    total: pag.total ?? 0,
  };
};

/** Maps backend `422` field validation errors into React Hook Form `setError` calls. */
export const applyServerValidationErrors = (error, setError) => {
  if (error?.response?.status !== 422 || typeof setError !== "function") {
    return false;
  }

  const errors = error.response?.data?.errors;
  if (!errors || typeof errors !== "object") {
    return false;
  }

  let applied = false;
  for (const [field, value] of Object.entries(errors)) {
    const message = Array.isArray(value) ? value[0] : value;
    if (typeof message === "string" && message.length > 0) {
      setError(field, { type: "server", message });
      applied = true;
    }
  }

  return applied;
};
