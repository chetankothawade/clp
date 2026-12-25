import http from "../utils/http";
import { encodePathSegment } from "../utils/helpers";

/** Generates a unique client key so purchase retries do not credit duplicate loyalty points. */
export const createIdempotencyKey = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `pur-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

const purchaseService = {
  list: (params = {}, config = {}) => http.get("purchases", { params, ...config }),

  get: (uuid, config = {}) => http.get(`purchases/${encodePathSegment(uuid)}`, config),

  create: (data, idempotencyKey = createIdempotencyKey()) =>
    http.post("purchases", data, {
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
    }),
};

export default purchaseService;
