import crypto from "crypto";

export { default } from "./utils/logger.js";
export { default as logger } from "./utils/logger.js";
export { sendResponse, sendListResponse, handleError } from "./utils/response.js";
export { default as asyncHandler } from "./middlewares/asyncHandler.js";
export { default as requestId } from "./middlewares/requestId.js";
export { getServiceEnv } from "./config/env.js";
export { signToken, verifyToken } from "./utils/token.js";
export { BaseService } from "./utils/baseService.js";
export { getPaginationParams, buildPaginationMeta } from "./utils/pagination.js";
export { getAppTimezone, initializeAppTimezone } from "./utils/timezone.js";
export { BaseRepository } from "./repositories/baseRepository.js";
export { createIsAuthenticated } from "./middlewares/isAuthenticated.js";
export { authorizeRoles } from "./middlewares/authorizeRoles.js";
export { createErrorHandler } from "./middlewares/errorHandler.js";
export { createValidateRequest } from "./middlewares/validateRequest.js";

export const sharedHelpers = {
  createRequestId() {
    return crypto.randomUUID();
  },
};

export const sharedConstants = {
  DEFAULT_TIMEOUT_MS: 5000,
  DEFAULT_SERVICE_PORT: 3000,
};
