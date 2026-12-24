import express from "express";

import asyncHandler from "../middlewares/asyncHandler.js";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import { validateRequest } from "../middlewares/validateRequest.js";
import { userPermissionService } from "../services/userPermission.service.js";
import { sendResponse } from "../utils/response.js";

const router = express.Router();

router.get("/:userId", isAuthenticated, validateRequest("access.byUserId"), asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const role = String(req.user?.role || "").toLowerCase();
  const isAdmin = role === "admin" || role === "super_admin";
  const isSelf = String(req.user?.uuid || req.user?.id || "") === String(userId);
  if (!isAdmin && !isSelf) {
    return sendResponse(res, 403, false, "error.not_allowed");
  }
  const access = await userPermissionService.getUserModuleAccess(userId);
  return res.json({ success: true, access });
}));

export default router;
