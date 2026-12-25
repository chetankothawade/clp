// src/routes/cms.route.js
import express from "express";
import { listCms, createCms, updateCms, deleteCms, getCms, cmsStatus } from "../controllers/cms.controller.js";
import authorizeRoles from "../middlewares/authorizeRoles.js";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import { validateRequest } from "../middlewares/validateRequest.js";

const router = express.Router();
const adminOnly = [isAuthenticated, authorizeRoles("admin", "super_admin")];

router.route("/list").get(isAuthenticated, validateRequest("cms.list"), listCms);
router.route("/create").post(...adminOnly, validateRequest("cms.create"), createCms);
router.route("/update/:uuid").put(...adminOnly, validateRequest("cms.update"), updateCms);
router.route("/delete/:uuid").delete(...adminOnly, validateRequest("cms.delete"), deleteCms);
router.route("/get/:uuid").get(isAuthenticated, validateRequest("cms.get"), getCms);
router.route("/status/:uuid").put(...adminOnly, validateRequest("cms.status"), cmsStatus);

export default router;
