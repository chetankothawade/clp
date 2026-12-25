import crypto from "crypto";
import express from "express";
import db from "../models/index.js";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PLACEHOLDER_KEYS = new Set(["replace-me", "changeme", "change-me"]);

const hashKey = (value) => crypto.createHash("sha256").update(String(value)).digest();

// Compare fixed-length SHA-256 digests in constant time to prevent key-length or timing leaks.
const keysMatch = (provided = "", expected = "") => {
  if (!provided || !expected) return false;
  return crypto.timingSafeEqual(hashKey(provided), hashKey(expected));
};

const router = express.Router();
/**
 * Internal-only product snapshot endpoint consumed by `loyalty-service` during purchase creation.
 */
router.get("/products/:uuid/purchase-details", async (req, res, next) => {
  const requestId = req.get("X-Request-Id") || req.id;
  res.setHeader("X-Request-Id", requestId);
  const sendError = (status, code, message) => res.status(status).json({ success: false, code, message, requestId });

  const expectedKey = String(process.env.INTERNAL_SERVICE_KEY || "").trim();
  if (!expectedKey || PLACEHOLDER_KEYS.has(expectedKey.toLowerCase())) {
    return sendError(500, "INTERNAL_KEY_MISSING", "Internal service key is not configured");
  }
  if (!keysMatch(req.get("X-Internal-Service-Key"), expectedKey)) {
    return sendError(401, "INTERNAL_UNAUTHORIZED", "Unauthorized internal request");
  }
  if (!UUID_REGEX.test(String(req.params.uuid || ""))) {
    return sendError(400, "INVALID_PRODUCT_UUID", "Invalid product UUID");
  }

  try {
    const product = await db.Product.findOne({
      where: { uuid: req.params.uuid, status: "active" },
      attributes: ["uuid", "name", "sku", "status", "price", "loyalty_points"],
      include: [{ model: db.Category, as: "category", attributes: ["uuid", "name"] }],
    });
    if (!product) return sendError(404, "PRODUCT_UNAVAILABLE", "Product unavailable");
    return res.json({ success: true, data: { product: product.toJSON() }, requestId });
  } catch (error) {
    return next(error);
  }
});
export default router;
