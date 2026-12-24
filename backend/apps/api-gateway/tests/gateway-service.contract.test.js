import assert from "node:assert/strict";
import http from "node:http";
import { after, before, test } from "node:test";
import jwt from "jsonwebtoken";

process.env.SECRET_KEY = "gateway-contract-secret";
process.env.JWT_ALGORITHM = "HS256";
process.env.LOYALTY_SERVICE_URL = "http://loyalty-service";

const { default: app } = await import("../app.js");

let server;
let baseUrl;
let gatewayPort;

const request = ({ method = "GET", path = "/", body, rawBody, headers = {} }) => new Promise((resolve, reject) => {
  const payload = rawBody ?? (body ? JSON.stringify(body) : undefined);
  const req = http.request({ hostname: "127.0.0.1", port: gatewayPort, path, method, headers: { ...(body && !rawBody ? { "content-type": "application/json" } : {}), ...headers } }, (res) => {
    const chunks = [];
    res.on("data", (chunk) => chunks.push(chunk));
    res.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      resolve({ status: res.statusCode, headers: res.headers, body: raw ? JSON.parse(raw) : undefined });
    });
  });
  req.on("error", reject);
  if (payload) req.write(payload);
  req.end();
});

before(async () => {
  server = await new Promise((resolve) => {
    const listener = app.listen(0, () => resolve(listener));
  });
  gatewayPort = server.address().port;
  baseUrl = `http://127.0.0.1:${gatewayPort}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
});

test("gateway forwards purchase creation contract headers to Loyalty Service", async () => {
  const token = jwt.sign({ sub: "00000000-0000-4000-8000-000000000007", role: "user", permissions: [] }, process.env.SECRET_KEY, {
    algorithm: "HS256",
    issuer: "auth-service",
    audience: "clp-api",
  });
  let forwarded;
  globalThis.fetch = async (url, options) => {
    forwarded = { url: url.toString(), options };
    return new Response(JSON.stringify({ success: true, data: { ok: true } }), {
      status: 201,
      headers: { "content-type": "application/json" },
    });
  };

  const response = await request({
    method: "POST",
    path: "/api/v1/purchases",
    headers: {
      authorization: `Bearer ${token}`,
      "x-request-id": "request-123",
      "idempotency-key": "purchase-key-123",
    },
    body: { product_uuid: "00000000-0000-4000-8000-000000000111", quantity: 1 },
  });

assert.equal(response.status, 201);
  assert.equal(forwarded.url, "http://loyalty-service/api/v1/purchases");
  assert.equal(forwarded.options.headers["X-Request-Id"], "request-123");
  assert.equal(forwarded.options.headers["X-User-Id"], "00000000-0000-4000-8000-000000000007");
  assert.equal(forwarded.options.headers["X-User-Role"], "user");
  assert.equal(forwarded.options.headers["idempotency-key"], "purchase-key-123");
});

test("gateway allows public login/register paths without authorization", async () => {
  let forwarded;
  globalThis.fetch = async (url, options) => {
    forwarded = { url: url.toString(), options };
    return new Response(JSON.stringify({ success: true, data: { token: "abc" } }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  const response = await request({
    method: "POST",
    path: "/api/v1/login",
    body: { email: "user@yopmail.com", password: "User@123" },
  });

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(forwarded.url, "http://127.0.0.1:8001/api/v1/login");
});

test("gateway rejects protected route without valid JWT", async () => {
  const response = await request({
    method: "GET",
    path: "/api/v1/dashboard",
  });

  assert.equal(response.status, 401);
  assert.equal(response.body.success, false);
  assert.ok(response.body.requestId);
});

test("gateway preserves raw multipart body on upload requests", async () => {
  const token = jwt.sign({ sub: "00000000-0000-4000-8000-000000000001", role: "admin", permissions: [] }, process.env.SECRET_KEY, {
    algorithm: "HS256",
    issuer: "auth-service",
    audience: "clp-api",
  });
  let forwardedBody;
  globalThis.fetch = async (url, options) => {
    forwardedBody = typeof options.body === "string"
      ? options.body
      : await new Response(options.body).text();
    return new Response(JSON.stringify({ success: true, url: "/uploads/editor/test.png" }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };
  const multipartBody = "--boundary123\r\nContent-Disposition: form-data; name=\"image\"; filename=\"a.png\"\r\n\r\nPNGDATA\r\n--boundary123--\r\n";

  const response = await request({
    method: "POST",
    path: "/api/v1/editor/upload",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "multipart/form-data; boundary=boundary123",
    },
    rawBody: multipartBody,
  });

  assert.equal(response.status, 200);
  assert.equal(forwardedBody, multipartBody);
});

test("gateway maps downstream timeouts to 504 and network errors to 502", async () => {
  const token = jwt.sign({ sub: "00000000-0000-4000-8000-000000000007", role: "user", permissions: [] }, process.env.SECRET_KEY, {
    algorithm: "HS256",
    issuer: "auth-service",
    audience: "clp-api",
  });
  globalThis.fetch = async () => {
    const err = new Error("aborted");
    err.name = "AbortError";
    throw err;
  };
  const timeoutRes = await request({
    method: "GET",
    path: "/api/v1/products",
    headers: { authorization: `Bearer ${token}` },
  });
  assert.equal(timeoutRes.status, 504);

  globalThis.fetch = async () => {
    throw new Error("ECONNREFUSED");
  };
  const downRes = await request({
    method: "GET",
    path: "/api/v1/purchases",
    headers: { authorization: `Bearer ${token}` },
  });
  assert.equal(downRes.status, 502);
});

test("gateway blocks path traversal bypasses and sets no-store cache headers", async () => {
  const token = jwt.sign({ sub: "00000000-0000-4000-8000-000000000007", role: "user", permissions: [] }, process.env.SECRET_KEY, {
    algorithm: "HS256",
    issuer: "auth-service",
    audience: "clp-api",
  });

  const resetTraversal = await request({
    method: "GET",
    path: "/api/v1/reset-password/../../user/list",
  });
  assert.equal(resetTraversal.status, 400);
  assert.equal(resetTraversal.headers["cache-control"], "no-store");

  const internalTraversal = await request({
    method: "GET",
    path: "/api/v1/products/../../../internal/products/00000000-0000-4000-8000-000000000111/purchase-details",
    headers: { authorization: `Bearer ${token}` },
  });
  assert.equal(internalTraversal.status, 400);
});

test("gateway returns clean JSON 400 on malformed JSON body", async () => {
  const res = await request({
    method: "POST",
    path: "/api/v1/login",
    headers: { "content-type": "application/json" },
    rawBody: "{invalid-json",
  });
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
  assert.ok(res.body.requestId);
});
