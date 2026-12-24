import http from "../utils/http";
import { encodePathSegment } from "../utils/helpers";

const redemptionService = {
  list: (params = {}, config = {}) => http.get("redemptions", { params, ...config }),

  get: (uuid, config = {}) => http.get(`redemptions/${encodePathSegment(uuid)}`, config),

  create: (data) => http.post("redemptions", data),
};

export default redemptionService;
