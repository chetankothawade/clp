export function createRateLimiter(rateLimit, { windowMs, max, message } = {}) {
  return rateLimit({
    windowMs: windowMs ?? Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
    max: max ?? Number(process.env.RATE_LIMIT_MAX || 300),
    standardHeaders: true,
    legacyHeaders: false,
    ...(message ? { message } : {}),
  });
}
