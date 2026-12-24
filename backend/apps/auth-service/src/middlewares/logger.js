import morgan from "morgan";

import logger from "../utils/logger.js";

morgan.token("request-id", (req) => req.id || "-");
morgan.token("safe-url", (req) => {
  const pathOnly = String(req.originalUrl || req.url || "").split("?")[0];
  return pathOnly.replace(/(\/reset-password\/)[^/]+/i, "$1[REDACTED]");
});

const requestLogger = morgan(
  ":method :safe-url :status :res[content-length] - :response-time ms request_id=:request-id",
  {
    stream: {
      write: (message) => {
        logger.info({ type: "http" }, message.trim());
      },
    },
  }
);

export default requestLogger;
