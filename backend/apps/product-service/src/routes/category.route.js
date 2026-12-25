// src/routes/category.route.js
import express from "express";
import {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getCategory,
  updateCategoryStatus,
  getCategoryList
} from "../controllers/category.controller.js";

import authorizeRoles from "../middlewares/authorizeRoles.js";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import { validateRequest } from "../middlewares/validateRequest.js";

const router = express.Router();
const adminOnly = [isAuthenticated, authorizeRoles("admin", "super_admin")];

router.route("/list").get(isAuthenticated, validateRequest("category.list"), listCategories);
router.route("/list/:id").get(isAuthenticated, validateRequest("category.list"), listCategories);
router.route("/create").post(...adminOnly, validateRequest("category.create"), createCategory);
router.route("/update/:uuid").put(...adminOnly, validateRequest("category.update"), updateCategory);
router.route("/delete/:uuid").delete(...adminOnly, validateRequest("category.delete"), deleteCategory);
router.route("/get/:uuid").get(isAuthenticated, validateRequest("category.get"), getCategory);
router.route("/status/:uuid").put(...adminOnly, validateRequest("category.status"), updateCategoryStatus);
router.route("/getList").get(isAuthenticated, getCategoryList);
export default router;
