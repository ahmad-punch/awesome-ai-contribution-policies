// Public API: look up how a project treats AI-assisted contributions.
import { readFileSync } from "node:fs";
import { parseRemoteUrl } from "./remote.js";

export { parseRemoteUrl, detectRemotes } from "./remote.js";
export { STANCES } from "./stances.js";

/** @typedef {import("./types.js").Policy} Policy */

const DATA_URL = new URL("../policies.json", import.meta.url);
const LOOKS_LIKE_REMOTE = /^[a-z][a-z0-9+.-]*:\/\/|^[^@/\s]+@[^:/\s]+:|^[^/\s]+:(?!\/\/)/i;

/** @type {Policy[] | undefined} */
let cache;
/** @type {Map<string, Policy> | undefined} */
let index;

function load() {
  if (!cache) {
    cache = /** @type {Policy[]} */ (JSON.parse(readFileSync(DATA_URL, "utf8")));
    index = new Map(cache.map((p) => [p.repo.toLowerCase(), p]));
  }
  return { policies: cache, byRepo: /** @type {Map<string, Policy>} */ (index) };
}

/**
 * Normalises user input (`owner/repo`, `github.com/owner/repo`, a git remote URL)
 * to the dataset key format.
 *
 * @param {string} ref
 * @returns {string}
 */
export function normalizeRepo(ref) {
  const trimmed = ref.trim();
  if (LOOKS_LIKE_REMOTE.test(trimmed)) return parseRemoteUrl(trimmed) ?? trimmed;
  return trimmed
    .replace(/^(www\.)?github\.com\//i, "")
    .replace(/\/+$/, "")
    .replace(/\.git$/, "");
}

/**
 * Returns the policy for a repository, or undefined when it is not in the dataset.
 * Accepts `owner/repo`, `host/path` for other forges, or a git remote URL; matching
 * is case-insensitive. When the repository itself is not listed but its organisation
 * has an organisation-wide entry (for example `kubeflow`), that entry is returned;
 * compare `policy.repo` with your input to tell the two apart.
 *
 * @param {string} ref
 * @returns {Policy | undefined}
 */
export function getPolicy(ref) {
  if (typeof ref !== "string") throw new TypeError(`getPolicy expects a string like "owner/repo", got ${typeof ref}.`);
  const { byRepo } = load();
  const segments = normalizeRepo(ref).toLowerCase().split("/").filter(Boolean);
  for (let length = segments.length; length > 0; length--) {
    const hit = byRepo.get(segments.slice(0, length).join("/"));
    if (hit) return structuredClone(hit);
  }
  return undefined;
}

/**
 * Returns every policy entry, sorted by project name. The array is a copy; mutating it
 * does not affect later calls.
 *
 * @returns {Policy[]}
 */
export function listPolicies() {
  return structuredClone(load().policies);
}
