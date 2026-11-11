#!/usr/bin/env node
// ai-policy: print how a project treats AI-assisted contributions.
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { detectRemotes, getPolicy, listPolicies, normalizeRepo } from "../src/index.js";
import { formatList, formatNotFound, formatPolicy } from "../src/format.js";

const EXIT = { OK: 0, NOT_LISTED: 1, USAGE: 2, NO_REPO: 3 };

const USAGE = `Usage: ai-policy [owner/repo | remote-url] [--json]
       ai-policy --list [--json]

Prints how a project treats AI-assisted contributions: stance, disclosure
format, gates, sanctions and the source to read.

With no argument, reads the "upstream" remote of the current git repository
(contributors usually work from a fork) and falls back to "origin".

Options:
  --json         Print the entry as JSON (null if not listed). With --list,
                 print the whole dataset.
  --list         List every project in the dataset.
  -h, --help     Show this help.
  -v, --version  Show the package version.

Exit codes:
  0  policy found, or --list, --help, --version
  1  the repository is not in the dataset
  2  invalid arguments
  3  no argument given and no repository detected from git remotes`;

/** @param {string} text */
function out(text) {
  process.stdout.write(`${text}\n`);
}

/** @param {string} text */
function err(text) {
  process.stderr.write(`${text}\n`);
}

/** @returns {{ values: { json?: boolean, list?: boolean, help?: boolean, version?: boolean }, positionals: string[] } | null} */
function parse() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        json: { type: "boolean" },
        list: { type: "boolean" },
        help: { type: "boolean", short: "h" },
        version: { type: "boolean", short: "v" },
      },
    });
  } catch (error) {
    err(`ai-policy: ${/** @type {Error} */ (error).message}\n\n${USAGE}`);
    return null;
  }
}

/**
 * Picks the repository to report on from the upstream and origin remotes. The first
 * remote that is in the dataset wins; otherwise the most preferred remote is reported.
 *
 * @returns {{ repo: string, remote: string } | { error: string }}
 */
function repoFromGit() {
  let remotes;
  try {
    remotes = detectRemotes();
  } catch (error) {
    return { error: `${/** @type {Error} */ (error).message} Run ai-policy inside a clone, or pass the project as owner/repo.` };
  }
  if (!remotes.length) {
    return { error: 'This repository has no "upstream" or "origin" remote. Pass the project as owner/repo, for example: ai-policy nestjs/nest' };
  }
  const hosted = remotes.filter((r) => r.repo);
  if (!hosted.length) {
    return { error: `Remote "${remotes[0].name}" is not a hosted repository URL. Pass the project as owner/repo, for example: ai-policy nestjs/nest` };
  }
  const chosen = hosted.find((r) => getPolicy(/** @type {string} */ (r.repo))) ?? hosted[0];
  return { repo: /** @type {string} */ (chosen.repo), remote: chosen.name };
}

function version() {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  return pkg.version;
}

/** @returns {number} */
function main() {
  const args = parse();
  if (!args) return EXIT.USAGE;
  const { values, positionals } = args;

  if (values.help) {
    out(USAGE);
    return EXIT.OK;
  }
  if (values.version) {
    out(version());
    return EXIT.OK;
  }
  if (positionals.length > 1 || (values.list && positionals.length) || positionals.some((p) => !normalizeRepo(p))) {
    err(`ai-policy: pass one repository such as nestjs/nest, or --list on its own.\n\n${USAGE}`);
    return EXIT.USAGE;
  }

  if (values.list) {
    const policies = listPolicies();
    out(values.json ? JSON.stringify(policies, null, 2) : formatList(policies));
    return EXIT.OK;
  }

  const target = positionals.length ? { repo: normalizeRepo(positionals[0]), remote: undefined } : repoFromGit();
  if ("error" in target) {
    err(`ai-policy: ${target.error}`);
    return EXIT.NO_REPO;
  }

  const policy = getPolicy(target.repo);
  if (!policy) {
    const message = formatNotFound(target.repo, { remote: target.remote, total: listPolicies().length });
    if (values.json) {
      out("null");
      err(message);
    } else {
      out(message);
    }
    return EXIT.NOT_LISTED;
  }

  out(values.json ? JSON.stringify(policy, null, 2) : formatPolicy(policy, { queried: target.repo, remote: target.remote }));
  return EXIT.OK;
}

process.exitCode = main();
