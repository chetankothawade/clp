import { verifyToken } from "../utils/token.js";
import logger from "../utils/logger.js";

export function createIsAuthenticated({ verifyFn = verifyToken, log = logger } = {}) {
  return async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;

      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
          success: false,
          message: "No token provided, authorization denied",
          requestId: req.id,
        });
      }

      const token = authHeader.split(" ")[1];
      let decoded = verifyFn(token);
      if (!decoded) {
        decoded = verifyFn(token, "admin");
      }

      if (!decoded) {
        return res.status(401).json({
          success: false,
          message: "Invalid or expired token",
          requestId: req.id,
        });
      }

      const gatewayUserId = req.get("X-User-Id");
      const gatewayRole = req.get("X-User-Role");
      const tokenUserId = decoded.sub || decoded.id;
      if (gatewayUserId && gatewayUserId !== tokenUserId) {
        return res.status(401).json({
          success: false,
          message: "Gateway identity does not match token",
          requestId: req.id,
        });
      }

      req.user = {
        id: gatewayUserId || tokenUserId,
        uuid: gatewayUserId || tokenUserId,
        role: gatewayRole || decoded.role,
      };

      return next();
    } catch (error) {
      log.error({ err: error }, "Auth middleware error");
      return res.status(401).json({
        success: false,
        message: "Not authorized, token failed",
        requestId: req.id,
      });
    }
  };
}
