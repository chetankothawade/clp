import http from "../utils/http";

const rewardService = {
  list: (params = {}, config = {}) => http.get("rewards", { params, ...config }),

  get: (uuid, config = {}) => http.get(`rewards/${uuid}`, config),

  create: (data) => http.post("rewards", data),

  update: (uuid, data) => http.put(`rewards/${uuid}`, data),

  updateStatus: (uuid, status) => http.patch(`rewards/${uuid}/status`, { status }),
};

export default rewardService;
