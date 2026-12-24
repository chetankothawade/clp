import http from "../utils/http";
import { encodePathSegment } from "../utils/helpers";

const userService = {
  list: (params = {}, config = {}) => http.get("user/list", { params, ...config }),

  get: (uuid, config = {}) => http.get(`user/get/${encodePathSegment(uuid)}`, config),

  getMe: (config = {}) => http.get("user/me", config),

  updateMe: (data) => http.put("user/me", data),

  create: (data) => http.post("user/create", data),

  update: (uuid, data) => http.put(`user/update/${encodePathSegment(uuid)}`, data),

  delete: (uuid) => http.patch(`user/delete/${encodePathSegment(uuid)}`),

  updateStatus: (uuid, status) =>
    http.put(`user/status/${encodePathSegment(uuid)}`, { status }),

  getList: (config = {}) => http.get("user/getList", config),
};

export default userService;
