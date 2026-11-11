// Temporary git repositories for remote detection tests.
import { execFileSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const TMP = realpathSync(tmpdir());

/** Environment that keeps the developer's git config and any enclosing repository out of the tests. */
export const GIT_ENV = {
  ...process.env,
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_CEILING_DIRECTORIES: TMP,
};

/** @returns {string} A new empty directory that is not inside any git repository. */
export function tempDir() {
  return mkdtempSync(join(TMP, "ai-policy-test-"));
}

/**
 * Creates a git repository with the given remotes, added in object order.
 *
 * @param {Record<string, string>} remotes
 * @returns {string}
 */
export function tempRepo(remotes = {}) {
  const dir = tempDir();
  execFileSync("git", ["init", "-q"], { cwd: dir, env: GIT_ENV });
  for (const [name, url] of Object.entries(remotes)) {
    execFileSync("git", ["remote", "add", name, url], { cwd: dir, env: GIT_ENV });
  }
  return dir;
}

/** @param {string} dir */
export function removeDir(dir) {
  rmSync(dir, { recursive: true, force: true });
}
