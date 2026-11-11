import type { Policy, RemoteCandidate, Stance } from "./types.js";

export type { Ecosystem, Policy, RemoteCandidate, Stance } from "./types.js";

/**
 * Returns the policy for a repository, or undefined when it is not in the dataset.
 * Accepts `owner/repo`, `host/path` for other forges, or a git remote URL; matching
 * is case-insensitive. Falls back to an organisation-wide entry (for example
 * `kubeflow`) when the repository itself is not listed.
 */
export function getPolicy(ref: string): Policy | undefined;

/** Returns a copy of every policy entry, sorted by project name. */
export function listPolicies(): Policy[];

/** Normalises `owner/repo`, `github.com/owner/repo` or a remote URL to the dataset key format. */
export function normalizeRepo(ref: string): string;

/**
 * Converts a git remote URL (https, ssh or scp-like) to `owner/repo` for GitHub or
 * `host/path` for other forges. Returns null for local paths.
 */
export function parseRemoteUrl(url: string): string | null;

/**
 * Reads the `upstream` and `origin` remotes of the repository at `cwd`, in that order.
 * Throws an Error with `code` "ENOGIT" (git missing), "ENOTREPO" (`cwd` is not a repository) or "EGIT".
 */
export function detectRemotes(options?: { cwd?: string }): RemoteCandidate[];

/** Stance keys with their display label and one-line meaning, strictest first. */
export const STANCES: ReadonlyArray<readonly [Stance, string, string]>;
