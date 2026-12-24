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

const imageFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif/;
  const extName = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimeType = file.mimetype.startsWith("image/");
  if (extName && mimeType) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed"));
  }
};

export const uploadImage = multer({
  storage: storage("uploads/images"),
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

export default { uploadImage };
