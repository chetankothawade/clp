import http from "../utils/http";

const redemptionService = {
  list: (params = {}, config = {}) => http.get("redemptions", { params, ...config }),

  get: (uuid, config = {}) => http.get(`redemptions/${uuid}`, config),

  create: (data) => http.post("redemptions", data),
};

export default redemptionService;
