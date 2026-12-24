import { createIsAuthenticated } from "@loyalty/shared";
import { verifyToken } from "../utils/token.js";
import logger from "../utils/logger.js";

export default createIsAuthenticated({ verifyFn: verifyToken, log: logger });
