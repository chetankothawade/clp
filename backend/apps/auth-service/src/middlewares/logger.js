import morgan from "morgan";
import { createRequestLogger } from "@loyalty/shared";
import logger from "../utils/logger.js";

export default createRequestLogger(morgan, { logger, redactResetToken: true });
