// routes/editor.route.js
import express from "express";
import authorizeRoles from "../middlewares/authorizeRoles.js";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import { uploadEditor } from "../utils/multer.js";
import verifyUploadedImage from "../middlewares/verifyUploadedImage.js";
import logger from "../utils/logger.js";


const router = express.Router();

router.post(
  "/upload",
  isAuthenticated,
  authorizeRoles("admin", "super_admin"),
  uploadEditor.single("image"),
  verifyUploadedImage,
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: "No file uploaded" });
      }

      const uploadPath = process.env.UPLOAD_PATH || "uploads";
      const relativePath = `/${uploadPath}/editor/${req.file.filename}`;
      const publicBaseUrl = process.env.PUBLIC_BASE_URL?.replace(/\/+$/, "");
      const fileUrl = publicBaseUrl ? `${publicBaseUrl}${relativePath}` : relativePath;

      return res.json({
        success: true,
        url: fileUrl, // 👈 CKEditor expects { default: "url" }, but we can handle that on frontend
      });
    } catch (err) {
      logger.error({ err }, "Editor upload failed");
      return res.status(500).json({ success: false, message: "Server error" });
    }
  }
);

export default router;
