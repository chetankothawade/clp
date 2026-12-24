import pino from "pino";

export const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "req.headers['x-internal-service-key']",
      "headers.authorization",
      "headers.cookie",
      "headers['x-internal-service-key']",
      "*.password",
      "*.token",
      "*.resetPasswordToken",
      "*.secret",
      "err.config.headers.authorization",
      "err.sql",
      "err.parameters",
    ],
    censor: "[REDACTED]",
  },
});

export default logger;
