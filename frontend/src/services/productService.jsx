import http from "../utils/http";

const productService = {
  list: (params = {}, config = {}) => http.get("products", { params, ...config }),

  get: (uuid, config = {}) => http.get(`products/${uuid}`, config),

  create: (data) => http.post("products", data),

  update: (uuid, data) => http.put(`products/${uuid}`, data),

  updateStatus: (uuid, status) => http.patch(`products/${uuid}/status`, { status }),
};

export default productService;
