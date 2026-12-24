import compression from "compression";

// Edge compression is handled by api-gateway; keep internal service hops uncompressed unless opted in.
const shouldCompress = process.env.ENABLE_SERVICE_COMPRESSION === "true";
const compressionMiddleware = shouldCompress ? compression() : (_req, _res, next) => next();

export default compressionMiddleware;
