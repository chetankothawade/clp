import http from "../utils/http";
import { encodePathSegment } from "../utils/helpers";

const rewardService = {
  list: (params = {}, config = {}) => http.get("rewards", { params, ...config }),

  get: (uuid, config = {}) => http.get(`rewards/${encodePathSegment(uuid)}`, config),

  create: (data) => http.post("rewards", data),

  update: (uuid, data) => http.put(`rewards/${encodePathSegment(uuid)}`, data),

  updateStatus: (uuid, status) =>
    http.patch(`rewards/${encodePathSegment(uuid)}/status`, { status }),
};

export default rewardService;
