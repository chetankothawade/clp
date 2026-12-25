import path from "path";
import { apiCacheHeaders } from "../middlewares/apiCacheHeaders.js";

/**
 * Creates a configured Express application for a domain microservice with a consistent
 * security, parsing, i18n, health-probe, versioning, and error-handling pipeline.
 *
 * @param {object} config
 * @param {Function} config.express - Express module constructor.
 * @param {Function} config.cookieParser - Cookie parser middleware factory.
 * @param {object} config.db - Sequelize db registry used by the `/ready` probe.
 * @param {object} config.middlewares - Service-bound middleware implementations.
 * @param {object} [config.routes] - Optional `{ v1, v2, extra }` route mounts.
 * @param {boolean} [config.enableUploads=false] - Serve static uploads with strict framing/MIME headers.
 * @param {string} [config.uploadPath] - Relative upload folder path.
 * @returns {import("express").Express}
 */
export function createServiceApp({
  express,
  cookieParser,
  db,
  middlewares,
  routes,
  enableUploads = false,
  uploadPath = process.env.UPLOAD_PATH || "uploads",
}) {
  const app = express();
  const {
    requestId,
    helmetMiddleware,
    corsMiddleware,
    compressionMiddleware,
    requestLogger,
    i18nMiddleware,
    limiter,
    errorHandler,
  } = middlewares;

  if (enableUploads) {
    app.use(
      `/${uploadPath}`,
      express.static(path.join(process.cwd(), uploadPath), {
        dotfiles: "deny",
        index: false,
        setHeaders: (res) => {
          // Force non-executable handling on user-uploaded assets even if misclassified.
          res.setHeader("X-Content-Type-Options", "nosniff");
          res.setHeader("Content-Security-Policy", "default-src 'none'");
        },
      })
    );
  }

  // Register tracing and security headers before parsers/limiters so rejections keep request context.
  app.use(requestId);
  app.use(helmetMiddleware);
  app.use(corsMiddleware);
  app.use(compressionMiddleware);
  app.use(cookieParser());
  app.use(requestLogger);
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));
  app.use(i18nMiddleware);
  app.use(limiter);

  // Liveness stays DB-free; readiness verifies PostgreSQL connectivity before receiving traffic.
  app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok", requestId: req.id, timestamp: Date.now() });
  });

  app.get("/ready", async (req, res) => {
    try {
      await db.sequelize.authenticate();
      return res.status(200).json({ status: "ready", requestId: req.id, timestamp: Date.now() });
    } catch {
      return res.status(503).json({ status: "not_ready", requestId: req.id, timestamp: Date.now() });
    }
  });

  app.use("/api", apiCacheHeaders);
  if (routes?.v1) app.use("/api/v1", routes.v1);
  if (routes?.v2) app.use("/api/v2", routes.v2);
  for (const [mountPath, router] of routes?.extra || []) {
    app.use(mountPath, router);
  }

  app.use((req, res) => {
    res.status(404).json({ error: "Not found", requestId: req.id });
  });
  app.use(errorHandler);

  return app;
}
