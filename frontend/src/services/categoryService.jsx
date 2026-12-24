import http from "../utils/http";

const categoryService = {
  list: (parentId = null, params = {}, config = {}) => {
    const endpoint = parentId ? `category/list/${parentId}` : "category/list";
    return http.get(endpoint, { params, ...config });
  },

  get: (uuid, config = {}) => http.get(`category/get/${uuid}`, config),

  create: (data) => http.post("category/create", data),

  update: (uuid, data) => http.put(`category/update/${uuid}`, data),

  delete: (uuid) => http.delete(`category/delete/${uuid}`),

  updateStatus: (uuid, status) => http.put(`category/status/${uuid}`, { status }),

  getList: (config = {}) => http.get("category/getList", config),
};

export default categoryService;
