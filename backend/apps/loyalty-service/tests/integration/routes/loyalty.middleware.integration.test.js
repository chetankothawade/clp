import { jest, describe, it, expect, beforeAll, afterAll } from "@jest/globals";
import jwt from "jsonwebtoken";
import express from "express";
import http from "http";

process.env.SECRET_KEY = "loyalty-middleware-test-secret";
process.env.JWT_ALGORITHM = "HS256";

jest.unstable_mockModule("../../../src/models/index.js", () => ({
  default: {
    Purchase: {},
    Reward: {},
    Redemption: {},
    IdempotencyKey: {},
    sequelize: { authenticate: jest.fn() },
  },
}));

const { default: purchaseRouter } = await import("../../../src/routes/purchase.route.js");
const { default: rewardRouter } = await import("../../../src/routes/reward.route.js");
const { default: i18nMiddleware } = await import("../../../src/middlewares/i18n.js");
const { default: errorHandler } = await import("../../../src/middlewares/errorHandler.js");

const buildTestApp = () => {
  const app = express();
  app.use(express.json());
  app.use(i18nMiddleware);
  app.use("/api/v1/purchases", purchaseRouter);
  app.use("/api/v1/rewards", rewardRouter);
  app.use(errorHandler);
  return app;
};

const signTestToken = (role = "user", sub = "00000000-0000-4000-8000-000000000007") =>
  jwt.sign({ sub, role, permissions: [] }, process.env.SECRET_KEY, {
    algorithm: "HS256",
    issuer: "auth-service",
    audience: "clp-api",
  });

const requestJson = (baseUrl, { method = "GET", path = "/", headers = {}, body } = {}) =>
  new Promise((resolve, reject) => {
    const req = http.request(
      `${baseUrl}${path}`,
      { method, headers: { "content-type": "application/json", ...headers } },
      (res) => {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          resolve({ status: res.statusCode, data: text ? JSON.parse(text) : undefined });
        });
      }
    );
    req.on("error", reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });

describe("loyalty middleware-chain integration", () => {
  let server;
  let baseUrl;

  beforeAll(async () => {
    const app = buildTestApp();
    server = await new Promise((resolve) => {
      const listener = app.listen(0, () => resolve(listener));
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  afterAll(async () => {
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  });

  it("rejects unauthenticated requests with 401", async () => {
    const res = await requestJson(baseUrl, { method: "GET", path: "/api/v1/purchases" });
    expect(res.status).toBe(401);
    expect(res.data.success).toBe(false);
  });

  it("enforces role authorization (403) when customer calls admin reward creation", async () => {
    const token = signTestToken("user");
    const res = await requestJson(baseUrl, {
      method: "POST",
      path: "/api/v1/rewards",
      headers: { authorization: `Bearer ${token}` },
      body: { name: "Voucher", reward_type: "voucher", points_required: 100, stock: 5 },
    });
    expect(res.status).toBe(403);
    expect(res.data.success).toBe(false);
  });

  it("enforces Zod validation (422) on invalid purchase payload", async () => {
    const token = signTestToken("user");
    const res = await requestJson(baseUrl, {
      method: "POST",
      path: "/api/v1/purchases",
      headers: { authorization: `Bearer ${token}` },
      body: { product_uuid: "not-a-uuid", quantity: -1 },
    });
    expect(res.status).toBe(422);
    expect(res.data.success).toBe(false);
    expect(res.data.errors).toBeDefined();
  });

  it("rejects spoofed X-User-Role header that does not match JWT role", async () => {
    const token = signTestToken("user");
    const res = await requestJson(baseUrl, {
      method: "POST",
      path: "/api/v1/rewards",
      headers: {
        authorization: `Bearer ${token}`,
        "x-user-role": "super_admin",
      },
      body: { name: "Voucher", reward_type: "voucher", points_required: 100, stock: 5 },
    });
    expect(res.status).toBe(401);
    expect(res.data.success).toBe(false);
  });
});
