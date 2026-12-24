export function createCompressionMiddleware(compression) {
  const shouldCompress = process.env.ENABLE_SERVICE_COMPRESSION === "true";
  return shouldCompress ? compression() : (_req, _res, next) => next();
}
