import express from "express";

import authorizeRoles from "../middlewares/authorizeRoles.js";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import { validateRequest } from "../middlewares/validateRequest.js";
import {
  roleModuleMatrix,
  toggleRoleModule,
} from "../controllers/roleModule.controller.js";

const router = express.Router();
const adminOnly = [isAuthenticated, authorizeRoles("admin", "super_admin")];

router.get("/matrix", ...adminOnly, roleModuleMatrix);
router.post("/toggle", ...adminOnly, validateRequest("roleModule.toggle"), toggleRoleModule);

export default router;
