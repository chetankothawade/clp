import http from "../utils/http";
import { encodePathSegment } from "../utils/helpers";

const productService = {
  list: (params = {}, config = {}) => http.get("products", { params, ...config }),

  get: (uuid, config = {}) => http.get(`products/${encodePathSegment(uuid)}`, config),

  create: (data) => http.post("products", data),

  update: (uuid, data) => http.put(`products/${encodePathSegment(uuid)}`, data),

  updateStatus: (uuid, status) =>
    http.patch(`products/${encodePathSegment(uuid)}/status`, { status }),
};

export default productService;
