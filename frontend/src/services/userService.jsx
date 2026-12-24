import http from "../utils/http";

const userService = {
  list: (params = {}, config = {}) => http.get("user/list", { params, ...config }),

  get: (uuid, config = {}) => http.get(`user/get/${uuid}`, config),

  getMe: (config = {}) => http.get("user/me", config),

  updateMe: (data) => http.put("user/me", data),

  create: (data) => http.post("user/create", data),

  update: (uuid, data) => http.put(`user/update/${uuid}`, data),

  delete: (uuid) => http.patch(`user/delete/${uuid}`),

  updateStatus: (uuid, status) => http.put(`user/status/${uuid}`, { status }),

  getList: (config = {}) => http.get("user/getList", config),
};

export default userService;
