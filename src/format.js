// Plain-text rendering for the ai-policy CLI.
import { describeStance } from "./stances.js";

/** @typedef {import("./types.js").Policy} Policy */

export const HOMEPAGE = "https://github.com/ahmad-punch/awesome-ai-contribution-policies";
const WIDTH = 80;
const LABEL_WIDTH = 16;

const CO_AUTHOR = {
  required: "required for AI tools",
  forbidden: "forbidden for AI tools",
  discouraged: "discouraged for AI tools",
  unspecified: "not specified",
};

/**
 * @param {string} text
 * @param {number} width
 * @returns {string[]}
 */
function wrap(text, width) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (line && line.length + 1 + word.length > width) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  return line ? [...lines, line] : lines;
}

/**
 * @param {string} label
 * @param {string} value
 * @returns {string}
 */
function field(label, value) {
  const indent = " ".repeat(LABEL_WIDTH);
  const [first = "", ...rest] = wrap(value, WIDTH - LABEL_WIDTH);
  return [label.padEnd(LABEL_WIDTH) + first, ...rest.map((l) => indent + l)].join("\n");
}

/**
 * @param {Policy} policy
 * @returns {string}
 */
function disclosure(policy) {
  if (policy.stance === "disclose-required") return `required: ${policy.disclosure_format}`;
  if (policy.stance === "disclose-encouraged") return `encouraged: ${policy.disclosure_format}`;
  return policy.disclosure_format;
}

/**
 * @param {Policy} policy
 * @param {{ queried?: string, remote?: string }} [context]
 *   `queried` is the repo the user asked about (shown when an organisation-wide entry matched);
 *   `remote` is the git remote name the repo was detected from.
 * @returns {string}
 */
export function formatPolicy(policy, { queried, remote } = {}) {
  const stance = describeStance(policy.stance);
  const orgWide = queried && queried.toLowerCase() !== policy.repo.toLowerCase();
  const via = remote ? `  (from remote "${remote}")` : "";
  const lines = [`${policy.project}  ${policy.repo}${via}`];
  if (orgWide) lines.push(`Organisation-wide policy; ${queried} has no entry of its own.`);
  lines.push(
    "",
    field("Stance", `${stance.label}. ${stance.meaning}`),
    field("Disclosure", disclosure(policy)),
    field("Co-authored-by", CO_AUTHOR[policy.co_author_trailer_for_ai]),
    field("Agents allowed", policy.agents_allowed),
    field("Gates", policy.gates.join("; ") || "none"),
    field("Sanctions", policy.sanctions?.join("; ") || "none recorded"),
  );
  if (policy.pr_creation_policy === "collaborators_only") {
    lines.push(field("Pull requests", "collaborators only; outside contributors can only open issues"));
  }
  lines.push(policy.quote_kind === "verbatim" ? field("Quote", `"${policy.quote}"`) : field("Summary", policy.quote));
  if (policy.notes) lines.push(field("Notes", policy.notes));
  lines.push(field("Source", policy.source_url), field("Last verified", policy.last_verified));
  return lines.join("\n");
}

/**
 * @param {string} repo
 * @param {{ remote?: string, total: number }} context
 * @returns {string}
 */
export function formatNotFound(repo, { remote, total }) {
  const via = remote ? ` (from remote "${remote}")` : "";
  return [
    ...wrap(`${repo}${via} is not in the dataset of ${total} projects.`, WIDTH),
    ...wrap(
      "That only means nobody has recorded it yet. Read its CONTRIBUTING file, AGENTS.md and PR template before opening an AI-assisted pull request.",
      WIDTH,
    ),
    "",
    "Add it to the dataset:",
    `  ${HOMEPAGE}/blob/main/CONTRIBUTING.md`,
    `  ${HOMEPAGE}/issues/new?template=new-policy.yml`,
  ].join("\n");
}

/**
 * @param {Policy[]} policies
 * @returns {string}
 */
export function formatList(policies) {
  const stanceWidth = Math.max(6, ...policies.map((p) => p.stance.length)) + 2;
  const repoWidth = Math.max(4, ...policies.map((p) => p.repo.length)) + 2;
  const row = (/** @type {string[]} */ [stance, repo, project]) =>
    `${stance.padEnd(stanceWidth)}${repo.padEnd(repoWidth)}${project}`;
  return [
    row(["STANCE", "REPO", "PROJECT"]),
    ...policies.map((p) => row([p.stance, p.repo, p.project])),
    "",
    `${policies.length} projects. Run "ai-policy <owner/repo>" for details.`,
  ].join("\n");
}
