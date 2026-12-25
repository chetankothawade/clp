import { verifyToken } from "../utils/token.js";
import logger from "../utils/logger.js";

/**
 * Builds JWT authentication middleware that independently verifies Bearer tokens and ensures
 * any gateway-injected `X-User-Id` / `X-User-Role` headers match the cryptographically verified claims.
 *
 * @param {object} [options]
 * @param {Function} [options.verifyFn] - Token verification function.
 * @param {object} [options.log] - Logger instance.
 * @returns {import("express").RequestHandler}
 */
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
      const decoded = verifyFn(token);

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
      const tokenRole = String(decoded.role || "").trim().toLowerCase();

      // Reject mismatched forwarded identity headers so services never trust forged X-User-* values.
      if (gatewayUserId && String(gatewayUserId) !== String(tokenUserId)) {
        return res.status(401).json({
          success: false,
          message: "Gateway identity does not match token",
          requestId: req.id,
        });
      }

      if (gatewayRole && String(gatewayRole).trim().toLowerCase() !== tokenRole) {
        return res.status(401).json({
          success: false,
          message: "Gateway identity does not match token",
          requestId: req.id,
        });
      }

      req.user = {
        id: tokenUserId,
        uuid: tokenUserId,
        role: decoded.role,
        permissions: Array.isArray(decoded.permissions) ? decoded.permissions : [],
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
