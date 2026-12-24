import rateLimit from "express-rate-limit";
import { createRateLimiter } from "@loyalty/shared";

export default createRateLimiter(rateLimit);
