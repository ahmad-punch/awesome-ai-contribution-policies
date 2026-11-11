// Turns git remote URLs into dataset keys and reads remotes from a working tree.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const GITHUB_HOSTS = new Set(["github.com", "www.github.com", "ssh.github.com"]);
const SCHEME = /^([a-z][a-z0-9+.-]*):\/\//i;
// scp-like syntax: [user@]host:path, where the host has no slash and the path does not start with //
const SCP_LIKE = /^(?:[^@/\s]+@)?([^:/\s]+):(?!\/\/)(.+)$/;

/**
 * Converts a git remote URL into the key used in policies.json:
 * `owner/repo` for GitHub, `host/path` for any other forge. Returns null for
 * local paths and anything that is not a hosted repository URL.
 *
 * @param {string} url
 * @returns {string | null}
 */
export function parseRemoteUrl(url) {
  const location = splitRemote(String(url).trim());
  if (!location) return null;
  const segments = location.path
    .replace(/\.git\/?$/, "")
    .split("/")
    .filter((s) => s && s !== "~");
  if (!segments.length) return null;
  if (GITHUB_HOSTS.has(location.host)) {
    return segments.length >= 2 ? `${segments[0]}/${segments[1]}` : null;
  }
  return `${location.host}/${segments.join("/")}`;
}

/**
 * @param {string} raw
 * @returns {{ host: string, path: string } | null}
 */
function splitRemote(raw) {
  const scheme = raw.match(SCHEME);
  if (scheme) {
    if (scheme[1].toLowerCase() === "file") return null;
    try {
      const parsed = new URL(raw);
      return parsed.hostname ? { host: parsed.hostname.toLowerCase(), path: decodeURIComponent(parsed.pathname) } : null;
    } catch {
      return null;
    }
  }
  const scp = raw.match(SCP_LIKE);
  return scp ? { host: scp[1].toLowerCase(), path: scp[2] } : null;
}

/** @typedef {import("./types.js").RemoteCandidate} RemoteCandidate */

/** Remotes to inspect, most preferred first. Forks usually track the real project as `upstream`. */
export const PREFERRED_REMOTES = ["upstream", "origin"];

/**
 * Reads the `upstream` and `origin` remotes of the git repository at `cwd`,
 * in that order, skipping the ones that do not exist.
 *
 * @param {{ cwd?: string }} [options]
 * @returns {RemoteCandidate[]}
 * @throws {Error} with `code` "ENOGIT" when git is not installed, "ENOTREPO" when `cwd` is not inside a
 *   repository, or "EGIT" when git fails for another reason.
 */
export function detectRemotes({ cwd = process.cwd() } = {}) {
  if (!existsSync(cwd)) {
    throw Object.assign(new Error(`${cwd} does not exist.`), { code: "ENOTREPO" });
  }
  const names = git(["remote"], cwd).split("\n").filter(Boolean);
  return PREFERRED_REMOTES.filter((name) => names.includes(name)).map((name) => {
    const url = git(["remote", "get-url", name], cwd).trim();
    return { name, url, repo: parseRemoteUrl(url) };
  });
}

/**
 * @param {string[]} args
 * @param {string} cwd
 * @returns {string}
 */
function git(args, cwd) {
  try {
    return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (err) {
    const error = /** @type {NodeJS.ErrnoException & { stderr?: string }} */ (err);
    if (error.code === "ENOENT") {
      throw Object.assign(new Error("git is not installed or not on PATH."), { code: "ENOGIT" });
    }
    const detail = String(error.stderr ?? "").trim() || error.message;
    if (/not a git repository/i.test(detail)) {
      throw Object.assign(new Error(`${cwd} is not inside a git repository.`), { code: "ENOTREPO" });
    }
    throw Object.assign(new Error(`git ${args.join(" ")} failed: ${detail}`), { code: "EGIT" });
  }
}
