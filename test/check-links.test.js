import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { classify } from "../scripts/check-links.mjs";

describe("classify", () => {
  it("accepts successful probes", () => {
    assert.equal(classify({ ok: true, status: 200 }), "ok");
  });

  for (const status of [401, 403, 429]) {
    it(`treats ${status} as blocked, not dead`, () => {
      assert.equal(classify({ ok: false, status }), "blocked");
    });
  }

  for (const status of [404, 410, 500, 502, "timeout"]) {
    it(`treats ${status} as dead`, () => {
      assert.equal(classify({ ok: false, status }), "dead");
    });
  }

  it("treats DNS and connection errors as dead", () => {
    assert.equal(classify({ ok: false, status: "getaddrinfo ENOTFOUND example.invalid" }), "dead");
    assert.equal(classify({ ok: false, status: "fetch failed" }), "dead");
  });
});
