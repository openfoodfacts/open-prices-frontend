import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseJsonResponse, requireJsonResponse } from "./jsonResponse.js";

describe("parseJsonResponse", () => {
  it("parses valid JSON bodies", async () => {
    const res = new Response(JSON.stringify({ id: 42, ok: true }), {
      status: 200,
    });
    assert.deepEqual(await parseJsonResponse(res), { id: 42, ok: true });
  });

  it("returns null for 204/205 responses", async () => {
    assert.equal(
      await parseJsonResponse(new Response(null, { status: 204 })),
      null,
    );
    assert.equal(
      await parseJsonResponse(new Response(null, { status: 205 })),
      null,
    );
  });

  it("returns null for empty, whitespace, or malformed JSON bodies", async () => {
    assert.equal(
      await parseJsonResponse(new Response("", { status: 200 })),
      null,
    );
    assert.equal(
      await parseJsonResponse(new Response("   ", { status: 200 })),
      null,
    );
    assert.equal(
      await parseJsonResponse(
        new Response("<html>502</html>", { status: 502 }),
      ),
      null,
    );
  });
});

describe("requireJsonResponse", () => {
  it("returns parsed JSON object responses", async () => {
    const res = new Response(JSON.stringify({ id: 7 }), { status: 200 });
    assert.deepEqual(await requireJsonResponse(res), { id: 7 });
  });

  it("rejects on JSON array responses", async () => {
    await assert.rejects(
      () => requireJsonResponse(new Response("[]", { status: 200 })),
      /Expected JSON object response/,
    );
    await assert.rejects(
      () =>
        requireJsonResponse(
          new Response(JSON.stringify([{ id: 1 }]), { status: 200 }),
        ),
      /Expected JSON object response/,
    );
  });

  it("rejects on 204, empty, whitespace, malformed, or primitive responses", async () => {
    await assert.rejects(
      () => requireJsonResponse(new Response(null, { status: 204 })),
      /Expected JSON object response/,
    );
    await assert.rejects(
      () => requireJsonResponse(new Response("", { status: 200 })),
      /Expected JSON object response/,
    );
    await assert.rejects(
      () =>
        requireJsonResponse(new Response("<html>502</html>", { status: 502 })),
      /Expected JSON object response/,
    );
    await assert.rejects(
      () => requireJsonResponse(new Response("null", { status: 200 })),
      /Expected JSON object response/,
    );
  });
});
