// src/routes/user.route.js
import express from "express";
import { getMe, updateMe, listUser, createUser, updateUser, deleteUser, getUser, userStatus, getUserList, exportUsersCSV } from "../controllers/user.controller.js";
import authorizeRoles from "../middlewares/authorizeRoles.js";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import { validateRequest } from "../middlewares/validateRequest.js";
import { uploadImage } from '../utils/multer.js';
import verifyUploadedImage from "../middlewares/verifyUploadedImage.js";

const router = express.Router();
const adminOnly = [isAuthenticated, authorizeRoles("admin", "super_admin")];

router
  .route("/me")
  .get(isAuthenticated, validateRequest("user.me"), getMe)
  .put(isAuthenticated, uploadImage.single("avatar"), verifyUploadedImage, validateRequest("user.updateMe"), updateMe);
router.route("/list").get(...adminOnly, validateRequest("user.list"), listUser);
router.route("/create").post(...adminOnly, uploadImage.single("avatar"), verifyUploadedImage, validateRequest("user.create"), createUser);
router.route("/update/:uuid").put(...adminOnly, uploadImage.single("avatar"), verifyUploadedImage, validateRequest("user.update"), updateUser);
router.route("/delete/:uuid").patch(...adminOnly, validateRequest("user.delete"), deleteUser);
//router.route("/delete/:uuid").delete(isAuthenticated, deleteUser);
router.route("/get/:uuid").get(...adminOnly, validateRequest("user.get"), getUser);
router.route("/status/:uuid").put(...adminOnly, validateRequest("user.status"), userStatus);
router.route("/getList").get(...adminOnly, validateRequest("user.getList"), getUserList);
router.route("/export/csv").get(...adminOnly, validateRequest("user.exportCsv"), exportUsersCSV);

export default router;
