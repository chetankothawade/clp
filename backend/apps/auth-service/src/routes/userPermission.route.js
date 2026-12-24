import express from "express";
import authorizeRoles from "../middlewares/authorizeRoles.js";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import { validateRequest } from "../middlewares/validateRequest.js";
import {
  toggleUserPermission,
  getUsersModulesPermission,
  userModuleAccess,
  sidebarMenu,
} from "../controllers/userPermission.controller.js";

const router = express.Router();

router.use(isAuthenticated);

router.post("/toggle", authorizeRoles("admin", "super_admin"), validateRequest("userPermission.toggle"), toggleUserPermission);
router.get("/getAll/:uuid", authorizeRoles("admin", "super_admin"), validateRequest("userPermission.byUuid"), getUsersModulesPermission);
router.get("/module-access/:uuid", authorizeRoles("admin", "super_admin"), validateRequest("userPermission.byUuid"), userModuleAccess);
router.get("/side-menu", sidebarMenu);

export default router;
