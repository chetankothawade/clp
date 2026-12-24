import i18n from "i18n";
import { createI18nMiddleware } from "@loyalty/shared";
import logger from "../utils/logger.js";

export default createI18nMiddleware(i18n, { logger });
