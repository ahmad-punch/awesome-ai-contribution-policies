#!/usr/bin/env node
// Lists entries whose source_url is just the repository home page instead of the policy file.
// Usage: node scripts/root-links.mjs [--json]
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * @param {{ repo: string, source_url: string }} entry
 * @returns {boolean}
 */
export function linksToRepoRoot({ repo, source_url }) {
  const home = repo.split("/")[0].includes(".") ? `https://${repo}` : `https://github.com/${repo}`;
  const normalise = (/** @type {string} */ url) => url.replace(/\/+$/, "").replace(/\.git$/, "").toLowerCase();
  return normalise(source_url) === normalise(home);
}

function main() {
  const policies = JSON.parse(readFileSync(join(root, "policies.json"), "utf8"));
  const rootLinked = policies.filter(linksToRepoRoot);
  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(rootLinked.map(({ repo, stance }) => ({ repo, stance })), null, 2));
    return;
  }
  const withPolicy = rootLinked.filter((p) => p.stance !== "no-policy");
  const withoutPolicy = rootLinked.filter((p) => p.stance === "no-policy");
  console.log(`${rootLinked.length} of ${policies.length} entries link to a repository root instead of a policy file.\n`);
  console.log(`Have a policy but no file recorded (${withPolicy.length}). Find the file and update source_url:`);
  for (const p of withPolicy) console.log(`  ${p.stance.padEnd(20)}${p.repo}`);
  console.log(`\nNo policy found (${withoutPolicy.length}). The root link records where we looked:`);
  for (const p of withoutPolicy) console.log(`  ${p.repo}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
