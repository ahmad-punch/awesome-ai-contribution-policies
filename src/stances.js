// Display labels and one-line meanings for each stance, in severity order.
// Shared by the CLI and scripts/build-readme.mjs so both describe stances the same way.

/** @type {ReadonlyArray<readonly [import("./types.js").Stance, string, string]>} */
export const STANCES = [
  ["ban", "Ban", "AI-generated contributions are refused, sometimes with narrow exceptions."],
  ["restricted", "Restricted", "AI may assist, but creating code or running agents is limited or forbidden."],
  ["disclose-required", "Disclosure required", "AI help is allowed if you declare it in the format the project asks for."],
  ["disclose-encouraged", "Disclosure encouraged", "AI help is allowed; declaring it is appreciated but optional."],
  ["neutral", "Neutral", "The project addresses AI only through accountability or process rules."],
  ["encouraged", "Encouraged", "The project actively welcomes AI-assisted work."],
  ["no-policy", "No published policy", "No AI rule found in CONTRIBUTING, AGENTS.md or the PR template. Normal review rules apply."],
];

/**
 * @param {string} stance
 * @returns {{ label: string, meaning: string }}
 */
export function describeStance(stance) {
  const match = STANCES.find(([key]) => key === stance);
  return match ? { label: match[1], meaning: match[2] } : { label: stance, meaning: "" };
}
