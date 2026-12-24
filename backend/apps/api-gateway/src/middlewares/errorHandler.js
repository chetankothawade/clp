export function createGatewayErrorHandler(logger) {
  return (err, req, res, _next) => {
    if (err?.message === "Not allowed by CORS") {
      return res.status(403).json({ success: false, message: "Origin not allowed by CORS", requestId: req.requestId });
    }
    if (err?.type === "entity.parse.failed" || err instanceof SyntaxError) {
      return res.status(400).json({ success: false, message: "Malformed JSON request body", requestId: req.requestId });
    }
    if (err?.type === "entity.too.large" || err?.status === 413) {
      return res.status(413).json({ success: false, message: "Payload too large", requestId: req.requestId });
    }
    logger.error({ err, requestId: req.requestId, component: "api-gateway" }, "Unhandled gateway error");
    return res.status(500).json({ success: false, message: "Internal server error", requestId: req.requestId });
  };
}
