import http from "../utils/http";

const cmsService = {
  list: (params = {}, config = {}) => http.get("cms/list", { params, ...config }),

  get: (uuid, config = {}) => http.get(`cms/get/${uuid}`, config),

  create: (data) => http.post("cms/create", data),

  update: (uuid, data) => http.put(`cms/update/${uuid}`, data),

  delete: (uuid) => http.delete(`cms/delete/${uuid}`),

  updateStatus: (uuid, status) => http.put(`cms/status/${uuid}`, { status }),
};

export default cmsService;
