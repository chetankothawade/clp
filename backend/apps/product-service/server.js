import dotenv from "dotenv";
import { initializeAppTimezone } from "./src/bootstrap/timezone.js";
import ensureDatabase from "./src/bootstrap/ensureDatabase.js";

dotenv.config({ path: process.env.DOTENV_CONFIG_PATH || ".env.local" });

initializeAppTimezone();

const [{ default: app }, { default: logger }, { default: db }] = await Promise.all([
  import("./app.js"),
  import("./src/utils/logger.js"),
  import("./src/models/index.js"),
]);

const PORT = Number.parseInt(process.env.PORT, 10) || 8002;

try {
  const { database, created } = await ensureDatabase();
  if (created) {
    logger.info({ database }, "Database created because it did not exist");
  } else {
    logger.info({ database }, "Database already exists");
  }
  await db.sequelize.authenticate();
  logger.info("Database connection established");
} catch (err) {
  logger.error({ err }, "Unable to connect to the database");
  process.exit(1);
}

const server = app.listen(PORT, () => {
  logger.info({ port: PORT }, "Server is running");
});
server.keepAliveTimeout = Number(process.env.HTTP_KEEP_ALIVE_TIMEOUT_MS || 65000);
server.headersTimeout = Number(process.env.HTTP_HEADERS_TIMEOUT_MS || 66000);

const shutdown = (signal) => {
  logger.info({ signal }, "Shutting down gracefully");
  server.close(async () => {
    try {
      await db.sequelize.close();
      process.exit(0);
    } catch (err) {
      logger.error({ err }, "Error during database shutdown");
      process.exit(1);
    }
  });
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

export default server;
