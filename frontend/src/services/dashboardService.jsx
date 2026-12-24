import http from "../utils/http";

const dashboardService = {
  getSummary(params = {}, config = {}) {
    return http.get("dashboard", { params, ...config });
  },
};

export default dashboardService;
