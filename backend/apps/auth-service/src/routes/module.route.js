import express from "express";

import authorizeRoles from "../middlewares/authorizeRoles.js";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import { listModule, createModule, updateModule, deleteModule, getModule, moduleStatus, getModuleList } from "../controllers/module.controller.js";
import { validateRequest } from "../middlewares/validateRequest.js";

const router = express.Router();
const adminOnly = [isAuthenticated, authorizeRoles("admin", "super_admin")];

router.route("/list").get(...adminOnly, validateRequest("module.list"), listModule);
router.route("/list/:id").get(...adminOnly, validateRequest("module.list"), listModule);
router.route("/create").post(...adminOnly, validateRequest("module.create"), createModule);
router.route("/update/:uuid").put(...adminOnly, validateRequest("module.update"), updateModule);
router.route("/delete/:uuid").delete(...adminOnly, validateRequest("module.delete"), deleteModule);
router.route("/get/:uuid").get(...adminOnly, validateRequest("module.get"), getModule);
router.route("/status/:uuid").put(...adminOnly, validateRequest("module.status"), moduleStatus);
router.route("/getList").get(...adminOnly, getModuleList);

export default router;
