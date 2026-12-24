import multer from "multer";
import { ValidationError } from "sequelize";
import { createErrorHandler } from "@loyalty/shared";
import logger from "../utils/logger.js";

export const errorHandler = createErrorHandler({
  MulterError: multer.MulterError,
  ValidationError,
  log: logger,
});

export default errorHandler;
