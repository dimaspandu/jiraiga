import test from "node:test";
import assert from "node:assert/strict";
import { ApiError, request, requestWithMeta } from "../src/services/api.js";

test("request includes credentials and returns parsed JSON", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, "/api/v1/auth/me");
    assert.equal(options.credentials, "include");
    return new Response(JSON.stringify({ user: { id: 9 } }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  try {
    assert.deepEqual(await request("/api/v1/auth/me"), { user: { id: 9 } });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("request reports API errors with status and parsed payload", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ error: "No session" }), {
    status: 401,
    headers: { "content-type": "application/json" },
  });

  try {
    await assert.rejects(
      request("/api/v1/auth/me"),
      error => error instanceof ApiError
        && error.status === 401
        && error.message === "No session"
        && error.payload.error === "No session"
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("requestWithMeta handles empty responses and preserves headers", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(null, {
    status: 204,
    headers: { "x-pagination-count": "0" },
  });

  try {
    const result = await requestWithMeta("/api/v1/auth");
    assert.equal(result.data, "");
    assert.equal(result.status, 204);
    assert.equal(result.headers.get("x-pagination-count"), "0");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
