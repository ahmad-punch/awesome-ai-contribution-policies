import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import { detectRemotes, parseRemoteUrl } from "../src/index.js";
import { GIT_ENV, removeDir, tempDir, tempRepo } from "./helpers.js";

Object.assign(process.env, GIT_ENV);

describe("parseRemoteUrl", () => {
  const cases = [
    ["https://github.com/nestjs/nest.git", "nestjs/nest"],
    ["https://github.com/nestjs/nest", "nestjs/nest"],
    ["https://github.com/nestjs/nest/", "nestjs/nest"],
    ["http://github.com/nestjs/nest.git", "nestjs/nest"],
    ["https://user:token@github.com/nestjs/nest.git", "nestjs/nest"],
    ["https://www.github.com/nestjs/nest", "nestjs/nest"],
    ["git@github.com:nestjs/nest.git", "nestjs/nest"],
    ["git@GitHub.com:nestjs/nest.git", "nestjs/nest"],
    ["github.com:nestjs/nest", "nestjs/nest"],
    ["ssh://git@github.com/nestjs/nest.git", "nestjs/nest"],
    ["ssh://git@github.com:22/nestjs/nest.git", "nestjs/nest"],
    ["ssh://git@ssh.github.com:443/nestjs/nest.git", "nestjs/nest"],
    ["git+ssh://git@github.com/nestjs/nest.git", "nestjs/nest"],
    ["git://github.com/nestjs/nest.git", "nestjs/nest"],
    ["  https://github.com/nestjs/nest.git\n", "nestjs/nest"],
    ["https://gitlab.freedesktop.org/mesa/mesa.git", "gitlab.freedesktop.org/mesa/mesa"],
    ["git@gitlab.com:qemu-project/qemu.git", "gitlab.com/qemu-project/qemu"],
    ["https://codeberg.org/ziglang/zig", "codeberg.org/ziglang/zig"],
    ["git://gcc.gnu.org/git/gcc.git", "gcc.gnu.org/git/gcc"],
  ];
  for (const [url, expected] of cases) {
    it(`maps ${url.trim()} to ${expected}`, () => {
      assert.equal(parseRemoteUrl(url), expected);
    });
  }

  for (const url of ["/home/me/nest", "../nest", "file:///tmp/nest.git", "", "https://github.com/nestjs", "https://github.com/"]) {
    it(`returns null for ${JSON.stringify(url)}`, () => {
      assert.equal(parseRemoteUrl(url), null);
    });
  }
});

describe("detectRemotes", () => {
  const dirs = [];
  const repo = (/** @type {Record<string, string>} */ remotes) => {
    const dir = tempRepo(remotes);
    dirs.push(dir);
    return dir;
  };
  after(() => dirs.forEach(removeDir));

  it("reads origin", () => {
    const cwd = repo({ origin: "git@github.com:someone/nest.git" });
    assert.deepEqual(detectRemotes({ cwd }), [
      { name: "origin", url: "git@github.com:someone/nest.git", repo: "someone/nest" },
    ]);
  });

  it("lists upstream before origin regardless of the order they were added", () => {
    const cwd = repo({ origin: "https://github.com/someone/nest.git", upstream: "https://github.com/nestjs/nest.git" });
    assert.deepEqual(
      detectRemotes({ cwd }).map((r) => [r.name, r.repo]),
      [
        ["upstream", "nestjs/nest"],
        ["origin", "someone/nest"],
      ],
    );
  });

  it("ignores remotes other than upstream and origin", () => {
    const cwd = repo({ fork: "https://github.com/someone/nest.git" });
    assert.deepEqual(detectRemotes({ cwd }), []);
  });

  it("works from a subdirectory of the repository", () => {
    const cwd = join(repo({ origin: "https://github.com/nestjs/nest.git" }), "src");
    mkdirSync(cwd);
    assert.equal(detectRemotes({ cwd })[0].repo, "nestjs/nest");
  });

  it("keeps remotes that are local paths, with a null repo", () => {
    const cwd = repo({ origin: "/srv/git/nest.git" });
    assert.deepEqual(detectRemotes({ cwd }), [{ name: "origin", url: "/srv/git/nest.git", repo: null }]);
  });

  it("throws ENOTREPO outside a git repository", () => {
    const cwd = tempDir();
    dirs.push(cwd);
    assert.throws(() => detectRemotes({ cwd }), { code: "ENOTREPO" });
  });

  it("throws ENOTREPO for a directory that does not exist", () => {
    const parent = tempDir();
    dirs.push(parent);
    assert.throws(() => detectRemotes({ cwd: join(parent, "missing") }), { code: "ENOTREPO" });
  });
});
