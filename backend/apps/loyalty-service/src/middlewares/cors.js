import cors from "cors";

const isLocalDevEnv = ["development", "test"].includes(process.env.NODE_ENV || "development");
const configuredOrigins = (process.env.CLIENT_ORIGIN || (isLocalDevEnv ? "http://localhost:5173" : ""))
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsMiddleware = cors({
  origin(origin, callback) {
    if (!origin || configuredOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
});

export default corsMiddleware;
