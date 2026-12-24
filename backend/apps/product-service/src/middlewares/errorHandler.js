import { ValidationError } from "sequelize";
import { createErrorHandler } from "@loyalty/shared";
import logger from "../utils/logger.js";

export const errorHandler = createErrorHandler({
  ValidationError,
  log: logger,
});

export default errorHandler;
