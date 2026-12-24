export function createCorsOptions({ allowMissingOriginInDev = false, devFallbackOrigin = "http://localhost:5173" } = {}) {
  const isLocalDevEnv = ["development", "test"].includes(process.env.NODE_ENV || "development");
  const rawOrigin = process.env.CLIENT_ORIGIN || (!allowMissingOriginInDev && isLocalDevEnv ? devFallbackOrigin : "");
  const allowedOrigins = rawOrigin
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      if (allowMissingOriginInDev && allowedOrigins.length === 0 && isLocalDevEnv) return callback(null, true);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  };
}
