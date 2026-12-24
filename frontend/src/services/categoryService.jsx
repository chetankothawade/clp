import http from "../utils/http";
import { encodePathSegment } from "../utils/helpers";

const categoryService = {
  list: (parentId = null, params = {}, config = {}) => {
    const endpoint = parentId
      ? `category/list/${encodePathSegment(parentId)}`
      : "category/list";
    return http.get(endpoint, { params, ...config });
  },

  get: (uuid, config = {}) => http.get(`category/get/${encodePathSegment(uuid)}`, config),

  create: (data) => http.post("category/create", data),

  update: (uuid, data) => http.put(`category/update/${encodePathSegment(uuid)}`, data),

  delete: (uuid) => http.delete(`category/delete/${encodePathSegment(uuid)}`),

  updateStatus: (uuid, status) =>
    http.put(`category/status/${encodePathSegment(uuid)}`, { status }),

  getList: (config = {}) => http.get("category/getList", config),
};

export default categoryService;
