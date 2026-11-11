import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { getPolicy, listPolicies, normalizeRepo, STANCES } from "../src/index.js";

const data = JSON.parse(readFileSync(new URL("../policies.json", import.meta.url), "utf8"));
const schema = JSON.parse(readFileSync(new URL("../schema/policy.schema.json", import.meta.url), "utf8"));

describe("listPolicies", () => {
  it("returns every entry in file order", () => {
    assert.deepEqual(listPolicies(), data);
  });

  it("returns a copy that callers can mutate safely", () => {
    const first = listPolicies();
    first[0].stance = "ban";
    first.length = 0;
    assert.deepEqual(listPolicies(), data);
  });
});

describe("getPolicy", () => {
  it("finds an entry by owner/repo", () => {
    assert.equal(getPolicy("kubernetes/kubernetes")?.project, "Kubernetes");
  });

  it("matches case-insensitively", () => {
    assert.equal(getPolicy("NestJS/Nest")?.repo, "nestjs/nest");
  });

  it("accepts remote URLs and github.com prefixes", () => {
    for (const ref of ["git@github.com:nestjs/nest.git", "https://github.com/nestjs/nest", "github.com/nestjs/nest/"]) {
      assert.equal(getPolicy(ref)?.repo, "nestjs/nest", ref);
    }
  });

  it("finds entries hosted outside GitHub by host/path", () => {
    assert.equal(getPolicy("https://gitlab.freedesktop.org/mesa/mesa.git")?.repo, "gitlab.freedesktop.org/mesa/mesa");
  });

  it("falls back to an organisation-wide entry", () => {
    assert.equal(getPolicy("kubeflow/pipelines")?.repo, "kubeflow");
  });

  it("returns undefined for repositories that are not listed", () => {
    assert.equal(getPolicy("ahmad-punch/nestjs-idempotency"), undefined);
    assert.equal(getPolicy(""), undefined);
  });

  it("does not match a repository by its owner alone", () => {
    assert.equal(getPolicy("nestjs"), undefined);
  });

  it("finds every entry by its own repo key", () => {
    for (const entry of data) assert.deepEqual(getPolicy(entry.repo), entry);
  });

  it("returns a copy", () => {
    getPolicy("nestjs/nest").gates.push("mutated");
    assert.deepEqual(getPolicy("nestjs/nest").gates, []);
  });

  it("rejects non-string input with a TypeError", () => {
    assert.throws(() => getPolicy(/** @type {any} */ (undefined)), TypeError);
  });
});

describe("normalizeRepo", () => {
  it("strips github.com, .git and trailing slashes", () => {
    assert.equal(normalizeRepo(" www.github.com/nestjs/nest.git "), "nestjs/nest");
  });
});

describe("STANCES", () => {
  it("covers exactly the stances allowed by the schema", () => {
    const allowed = schema.$defs.policy.properties.stance.enum;
    assert.deepEqual(STANCES.map(([key]) => key).sort(), [...allowed].sort());
  });
});
