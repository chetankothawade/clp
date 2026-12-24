import path from "path";
import { apiCacheHeaders } from "../middlewares/apiCacheHeaders.js";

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
          res.setHeader("X-Content-Type-Options", "nosniff");
          res.setHeader("Content-Security-Policy", "default-src 'none'");
        },
      })
    );
  }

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
