import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { after, describe, it } from "node:test";
import { getPolicy, listPolicies } from "../src/index.js";
import { GIT_ENV, removeDir, tempDir, tempRepo } from "./helpers.js";

const BIN = fileURLToPath(new URL("../bin/ai-policy.js", import.meta.url));
const CONTRIBUTING = "awesome-ai-contribution-policies/blob/main/CONTRIBUTING.md";
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const dirs = [];
after(() => dirs.forEach(removeDir));

/**
 * @param {string[]} args
 * @param {string} [cwd]
 */
function run(args, cwd = process.cwd()) {
  const result = spawnSync(process.execPath, [BIN, ...args], { cwd, env: GIT_ENV, encoding: "utf8" });
  return { code: result.status, stdout: result.stdout, stderr: result.stderr };
}

/** @param {Record<string, string>} remotes */
function repo(remotes) {
  const dir = tempRepo(remotes);
  dirs.push(dir);
  return dir;
}

describe("ai-policy owner/repo", () => {
  it("prints a readable policy block", () => {
    const { code, stdout } = run(["kubernetes/kubernetes"]);
    assert.equal(code, 0);
    assert.match(stdout, /^Kubernetes {2}kubernetes\/kubernetes\n/);
    assert.match(stdout, /Stance +Disclosure required\./);
    assert.match(stdout, /Disclosure +required: One sentence in the PR description/);
    assert.match(stdout, /Co-authored-by +forbidden for AI tools/);
    assert.match(stdout, /Sanctions +PR closed/);
    assert.match(stdout, /Source +https:\/\/www\.kubernetes\.dev\//);
  });

  it("prints the raw entry with --json", () => {
    const { code, stdout } = run(["git@github.com:nestjs/nest.git", "--json"]);
    assert.equal(code, 0);
    assert.deepEqual(JSON.parse(stdout), getPolicy("nestjs/nest"));
  });

  it("says when an organisation-wide entry matched", () => {
    const { code, stdout } = run(["kubeflow/pipelines"]);
    assert.equal(code, 0);
    assert.match(stdout, /Organisation-wide policy; kubeflow\/pipelines has no entry of its own/);
  });

  it("exits 1 and links to CONTRIBUTING for unlisted repositories", () => {
    const { code, stdout } = run(["someone/unlisted"]);
    assert.equal(code, 1);
    assert.match(stdout, /someone\/unlisted is not in the dataset/);
    assert.ok(stdout.includes(CONTRIBUTING));
  });

  it("prints null and explains on stderr with --json", () => {
    const { code, stdout, stderr } = run(["someone/unlisted", "--json"]);
    assert.equal(code, 1);
    assert.equal(JSON.parse(stdout), null);
    assert.ok(stderr.includes(CONTRIBUTING));
  });
});

describe("ai-policy with no argument", () => {
  it("prefers the upstream remote of a fork", () => {
    const cwd = repo({ origin: "git@github.com:someone/nest.git", upstream: "https://github.com/nestjs/nest.git" });
    const { code, stdout } = run([], cwd);
    assert.equal(code, 0);
    assert.match(stdout, /^NestJS {2}nestjs\/nest {2}\(from remote "upstream"\)/);
  });

  it("uses origin when there is no upstream", () => {
    const cwd = repo({ origin: "ssh://git@github.com/kubernetes/kubernetes.git" });
    const { code, stdout } = run([], cwd);
    assert.equal(code, 0);
    assert.match(stdout, /^Kubernetes {2}kubernetes\/kubernetes {2}\(from remote "origin"\)/);
  });

  it("uses origin when only origin is in the dataset", () => {
    const cwd = repo({ origin: "https://github.com/nestjs/nest.git", upstream: "https://github.com/someone/nest.git" });
    assert.match(run([], cwd).stdout, /\(from remote "origin"\)/);
  });

  it("reports the upstream remote when neither remote is listed", () => {
    const cwd = repo({ origin: "https://github.com/me/tool.git", upstream: "https://github.com/someone/tool.git" });
    const { code, stdout } = run([], cwd);
    assert.equal(code, 1);
    assert.match(stdout, /^someone\/tool \(from remote "upstream"\) is not in the dataset/);
  });

  it("exits 3 outside a git repository", () => {
    const cwd = tempDir();
    dirs.push(cwd);
    const { code, stderr } = run([], cwd);
    assert.equal(code, 3);
    assert.match(stderr, /not inside a git repository.*pass the project as owner\/repo/);
  });

  it("exits 3 when the repository has no upstream or origin", () => {
    const { code, stderr } = run([], repo({ fork: "https://github.com/nestjs/nest.git" }));
    assert.equal(code, 3);
    assert.match(stderr, /no "upstream" or "origin" remote/);
  });

  it("exits 3 when origin is a local path", () => {
    const { code, stderr } = run([], repo({ origin: "/srv/git/tool.git" }));
    assert.equal(code, 3);
    assert.match(stderr, /Remote "origin" is not a hosted repository URL/);
  });
});

describe("ai-policy --list", () => {
  it("prints one row per project", () => {
    const { code, stdout } = run(["--list"]);
    const total = listPolicies().length;
    assert.equal(code, 0);
    assert.match(stdout, /^STANCE +REPO +PROJECT\n/);
    assert.match(stdout, /\nban +gcc\.gnu\.org\/git\/gcc +GCC\n/);
    assert.match(stdout, new RegExp(`\\n${total} projects\\.`));
  });

  it("prints the whole dataset with --json", () => {
    const { code, stdout } = run(["--list", "--json"]);
    assert.equal(code, 0);
    assert.deepEqual(JSON.parse(stdout), listPolicies());
  });
});

describe("ai-policy usage", () => {
  it("prints help with exit codes", () => {
    const { code, stdout } = run(["--help"]);
    assert.equal(code, 0);
    assert.match(stdout, /Exit codes:/);
  });

  it("prints the package version", () => {
    assert.equal(run(["--version"]).stdout.trim(), pkg.version);
  });

  for (const args of [["--bogus"], ["a/b", "c/d"], ["--list", "nestjs/nest"], [""]]) {
    it(`exits 2 for ${JSON.stringify(args)}`, () => {
      const { code, stderr } = run(args);
      assert.equal(code, 2);
      assert.match(stderr, /Usage: ai-policy/);
    });
  }
});
