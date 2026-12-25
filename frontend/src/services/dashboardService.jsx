import http from "../utils/http";
import userService from "./userService";
import moduleService from "./moduleService";
import productService from "./productService";
import rewardService from "./rewardService";
import { extractPagination, isApiSuccess } from "../utils/apiResponse";

const readCount = (settledResult) => {
  if (settledResult?.status !== "fulfilled") return 0;
  const response = settledResult.value;
  if (!isApiSuccess(response)) return 0;
  return extractPagination(response.data).total;
};

const readList = (settledResult, key) => {
  if (settledResult?.status !== "fulfilled") return [];
  const response = settledResult.value;
  if (!isApiSuccess(response)) return [];
  const list = key ? response.data?.data?.[key] : response.data?.data;
  return Array.isArray(list) ? list : [];
};

const dashboardService = {
  getCustomerSummary(config = {}) {
    return http.get("dashboard", config);
  },

  // Use allSettled so partial module permission denials on one card do not break the entire dashboard.
  async getAdminSummary(config = {}) {
    const [usersRes, modulesRes, productsRes, rewardsRes] = await Promise.allSettled([
      userService.list({ page: 1, limit: 5 }, config),
      moduleService.list(null, { page: 1, limit: 5 }, config),
      productService.list({ page: 1, limit: 5 }, config),
      rewardService.list({ page: 1, limit: 5 }, config),
    ]);

    return {
      kpis: {
        totalUsers: readCount(usersRes),
        totalModules: readCount(modulesRes),
        totalProducts: readCount(productsRes),
        totalRewards: readCount(rewardsRes),
      },
      recentUsers: readList(usersRes, "users"),
      recentRewards: readList(rewardsRes, "rewards"),
    };
  },
};

export default dashboardService;
