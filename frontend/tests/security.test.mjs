import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  isValidTokenFormat,
  parseJwtPayload,
  isTokenExpired,
  isUsableToken,
} from "../src/utils/token.js";
import {
  isSafeUrl,
  encodePathSegment,
  sanitizeHtmlContent,
} from "../src/utils/sanitize.js";

const encodeJwt = (payload) => {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${header}.${body}.signature`;
};

describe("token security utilities", () => {
  it("validates token string formatting", () => {
    assert.equal(isValidTokenFormat(""), false);
    assert.equal(isValidTokenFormat("   "), false);
    assert.equal(isValidTokenFormat("bad token with space"), false);
    assert.equal(isValidTokenFormat("valid.jwt.token"), true);
  });

  it("detects expired vs active JWT exp claims", () => {
    const expiredJwt = encodeJwt({ sub: "u1", exp: Math.floor(Date.now() / 1000) - 60 });
    const activeJwt = encodeJwt({ sub: "u1", exp: Math.floor(Date.now() / 1000) + 3600 });

    assert.equal(parseJwtPayload(activeJwt)?.sub, "u1");
    assert.equal(isTokenExpired(expiredJwt), true);
    assert.equal(isUsableToken(expiredJwt), false);
    assert.equal(isTokenExpired(activeJwt), false);
    assert.equal(isUsableToken(activeJwt), true);
  });
});

describe("URL & HTML sanitization utilities", () => {
  it("blocks dangerous and whitespace-obfuscated URL schemes", () => {
    assert.equal(isSafeUrl("https://example.com/path"), true);
    assert.equal(isSafeUrl("/uploads/banner.png"), true);
    assert.equal(isSafeUrl("//evil.example.com/phish"), false);
    assert.equal(isSafeUrl("javascript:alert(1)"), false);
    assert.equal(isSafeUrl("java\tscript:alert(1)"), false);
    assert.equal(isSafeUrl("vbscript:msgbox(1)"), false);
    assert.equal(isSafeUrl("data:text/html,<script>alert(1)</script>"), false);
    assert.equal(isSafeUrl("data:image/svg+xml;base64,PHN2Zz4=", { allowDataImage: true }), false);
    assert.equal(isSafeUrl("data:image/png;base64,iVBORw0KGgo=", { allowDataImage: true }), true);
    assert.equal(isSafeUrl("mailto:support@example.com", { allowMailTel: true }), true);
    assert.equal(isSafeUrl("mailto:support@example.com", { allowMailTel: false }), false);
  });

  it("encodes path traversal characters cleanly", () => {
    assert.equal(encodePathSegment("../me"), "..%2Fme");
    assert.equal(encodePathSegment("123?admin=true"), "123%3Fadmin%3Dtrue");
  });

  it("escapes markup safely when DOMParser is unavailable", () => {
    const escaped = sanitizeHtmlContent('<img src="x" onerror="alert(1)">');
    assert.equal(escaped.includes("<"), false);
    assert.equal(escaped.includes("&lt;img"), true);
  });
});
