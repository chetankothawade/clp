import dotenv from "dotenv";
import { startService } from "@loyalty/shared";
import { initializeAppTimezone } from "./src/bootstrap/timezone.js";
import ensureDatabase from "./src/bootstrap/ensureDatabase.js";

dotenv.config({ path: process.env.DOTENV_CONFIG_PATH || ".env.local" });
initializeAppTimezone();

const [{ default: app }, { default: logger }, { default: db }] = await Promise.all([
  import("./app.js"),
  import("./src/utils/logger.js"),
  import("./src/models/index.js"),
]);

export default await startService({
  app,
  port: Number.parseInt(process.env.PORT, 10) || 8003,
  logger,
  db,
  ensureDatabase,
});
