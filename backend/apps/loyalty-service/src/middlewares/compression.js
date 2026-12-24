import compression from "compression";
import { createCompressionMiddleware } from "@loyalty/shared";

export default createCompressionMiddleware(compression);
