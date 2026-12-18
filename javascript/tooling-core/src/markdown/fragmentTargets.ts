import type {
  HeadingRecord,
  LinkRecord,
  LinkValidationWarning,
} from "./types.js";
import type { LinkStyle } from "./slug.js";

export type FragmentResolution = "missing" | "valid" | "valid-not-on-github";

/**
 * Resolves a #fragment against a document's headings (slugs already assigned
 * for the style in use) and its explicit <a id>/<a name> anchors.
 * Pure function — no I/O.
 */
export function resolveFragment(
  fragment: string,
  headings: HeadingRecord[],
  anchors: string[],
  linkStyle: LinkStyle
): FragmentResolution {
  const heading = headings.find((h) => h.slug === fragment);
  if (heading !== undefined) {
    return linkStyle === "forgejo" && heading.githubSlug !== fragment
      ? "valid-not-on-github"
      : "valid";
  }
  return anchors.includes(fragment) ? "valid" : "missing";
}

export function portabilityWarning(
  sourceFilePath: string,
  link: LinkRecord,
  fragment: string,
  headings: HeadingRecord[]
): LinkValidationWarning {
  const githubSlug = headings.find((h) => h.slug === fragment)?.githubSlug;
  return {
    file: sourceFilePath,
    line: link.line,
    link: link.href,
    reason: `anchor is valid on Forgejo but would not resolve on GitHub (GitHub id: #${githubSlug})`,
  };
}
