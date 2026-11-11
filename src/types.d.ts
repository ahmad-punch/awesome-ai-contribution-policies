// Types for entries in policies.json. Keep in sync with schema/policy.schema.json.

export type Stance =
  | "ban"
  | "restricted"
  | "disclose-required"
  | "disclose-encouraged"
  | "neutral"
  | "encouraged"
  | "no-policy";

export type Ecosystem =
  | "c-cpp"
  | "go"
  | "java"
  | "javascript-typescript"
  | "python"
  | "ruby"
  | "rust"
  | "zig"
  | "linux-distribution"
  | "foundation"
  | "multi";

export interface Policy {
  /** Human-readable project name. */
  project: string;
  /** `owner/name` on GitHub, `host/path` on other forges, or an organisation for org-wide policies. Unique key. */
  repo: string;
  ecosystem: Ecosystem;
  stance: Stance;
  /** Whether autonomous coding agents may open or author contributions. */
  agents_allowed: "yes" | "no" | "supervised" | "unknown";
  /** Where and how AI use is declared, or "none". */
  disclosure_format: string;
  /** Policy on `Co-authored-by` trailers naming an AI tool. */
  co_author_trailer_for_ai: "required" | "forbidden" | "discouraged" | "unspecified";
  /** Process hurdles before a PR is considered. */
  gates: string[];
  /** GitHub's pull_request_creation_policy setting, where measured. */
  pr_creation_policy?: "all" | "collaborators_only";
  sanctions?: string[];
  /** At most 300 characters. */
  quote: string;
  quote_kind: "verbatim" | "summary";
  source_url: string;
  /** YYYY, YYYY-MM or YYYY-MM-DD. */
  policy_date?: string;
  /** YYYY, YYYY-MM or YYYY-MM-DD: when the source was last read. */
  last_verified: string;
  notes?: string;
}

export interface RemoteCandidate {
  /** Remote name, `upstream` or `origin`. */
  name: string;
  /** URL as reported by `git remote get-url`. */
  url: string;
  /** Dataset key, or null if the URL is not a hosted repository. */
  repo: string | null;
}
