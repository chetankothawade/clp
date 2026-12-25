/**
 * Applies proxy-safe HTTP timeouts and SIGINT/SIGTERM graceful shutdown handlers.
 *
 * @param {import("http").Server} server
 * @param {object} [options]
 * @returns {import("http").Server}
 */
export function configureHttpServer(server, { logger = console, onClose, serviceName = "service" } = {}) {
  // Exceed typical 60s upstream/ALB idle timeouts to avoid premature socket resets on pooled requests.
  server.keepAliveTimeout = Number(process.env.HTTP_KEEP_ALIVE_TIMEOUT_MS || 65000);
  server.headersTimeout = Number(process.env.HTTP_HEADERS_TIMEOUT_MS || 66000);

  const shutdown = (signal) => {
    if (typeof logger.info === "function") {
      logger.info({ signal, serviceName }, "Shutting down gracefully");
    }
    server.close(async () => {
      try {
        if (onClose) await onClose();
        process.exit(0);
      } catch (err) {
        if (typeof logger.error === "function") {
          logger.error({ err, serviceName }, "Error during graceful shutdown");
        }
        process.exit(1);
      }
    });
    // Force exit if keep-alive or hung connections fail to drain within 10 seconds.
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
  return server;
}

/**
 * Bootstraps database readiness, starts HTTP listening, and wires graceful shutdown.
 *
 * @param {object} params
 * @returns {Promise<import("http").Server>}
 */
export async function startService({ app, port, logger, db, ensureDatabase }) {
  try {
    if (ensureDatabase) {
      const { database, created } = await ensureDatabase();
      logger.info(
        { database },
        created ? "Database created because it did not exist" : "Database already exists"
      );
    }
    await db.sequelize.authenticate();
    logger.info("Database connection established");
  } catch (err) {
    logger.error({ err }, "Unable to connect to the database");
    process.exit(1);
  }

  const server = app.listen(port, () => {
    logger.info({ port }, "Server is running");
  });

  return configureHttpServer(server, {
    logger,
    onClose: () => db.sequelize.close(),
  });
}
