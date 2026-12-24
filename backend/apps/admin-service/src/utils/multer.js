import crypto from "crypto";
import fs from "fs";
import path from "path";
import multer from "multer";

const storage = (folder) => multer.diskStorage({
  destination: (req, file, cb) => {
    const targetDir = path.resolve(process.cwd(), folder);
    fs.mkdirSync(targetDir, { recursive: true });
    cb(null, targetDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${crypto.randomUUID()}${path.extname(file.originalname)}`);
  },
});

const ALLOWED_IMAGE_EXTENSIONS = /^\.(jpe?g|png|gif)$/i;
const ALLOWED_IMAGE_MIME_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/gif"]);

const editorFilter = (req, file, cb) => {
  const extName = ALLOWED_IMAGE_EXTENSIONS.test(path.extname(file.originalname || ""));
  const mimeType = ALLOWED_IMAGE_MIME_TYPES.has(String(file.mimetype || "").toLowerCase());
  if (extName && mimeType) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed"));
  }
};

export const uploadEditor = multer({
  storage: storage("uploads/editor"),
  fileFilter: editorFilter,
  limits: { fileSize: 10 * 1024 * 1024 },
});

export default { uploadEditor };
