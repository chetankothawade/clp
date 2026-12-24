import http from "../utils/http";
import { encodePathSegment } from "../utils/helpers";

const cmsService = {
  list: (params = {}, config = {}) => http.get("cms/list", { params, ...config }),

  get: (uuid, config = {}) => http.get(`cms/get/${encodePathSegment(uuid)}`, config),

  create: (data) => http.post("cms/create", data),

  update: (uuid, data) => http.put(`cms/update/${encodePathSegment(uuid)}`, data),

  delete: (uuid) => http.delete(`cms/delete/${encodePathSegment(uuid)}`),

  updateStatus: (uuid, status) =>
    http.put(`cms/status/${encodePathSegment(uuid)}`, { status }),
};

export default cmsService;
