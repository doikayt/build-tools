import GithubSlugger from "github-slugger";

/**
 * Heading anchor styles. "forgejo" is the default: it matches the ids Forgejo
 * (Codeberg) generates; "github" matches github-slugger.
 *
 * Forgejo rules were established from real Codeberg output (fixtures under
 * tests/markdown/fixtures/forgejo), Forgejo 17.0.0-178-4e13368+gitea-1.22.0,
 * captured 2026-12-17:
 *   - the slug is built from the RAW heading source, link URLs and markup
 *     characters included;
 *   - lowercase; every run of characters that are not letters, digits or
 *     underscores becomes ONE hyphen; leading/trailing hyphens are trimmed;
 *   - duplicates are numbered -1, -2 in document order (first has no suffix).
 * The rendered id carries a "user-content-" prefix; Forgejo adds it to
 * in-page links itself, so documents contain the bare slug.
 */
export type LinkStyle = "github" | "forgejo";

export const LINK_STYLES: readonly LinkStyle[] = ["forgejo", "github"];
export const DEFAULT_LINK_STYLE: LinkStyle = "forgejo";

export function isLinkStyle(value: unknown): value is LinkStyle {
  return value === "github" || value === "forgejo";
}

/**
 * What a heading contributes to slugging.
 * Producer: parseHeadings. Consumers: assignSlugs. Branching: forgejo uses
 * `source` (raw markdown), github uses `rawText` (rendered plain text).
 */
export interface SlugInput {
  rawText: string;
  source: string;
}

function forgejoBase(source: string): string {
  return source
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * The single place heading anchors are computed. Returns one unique slug per
 * heading, in document order, numbering duplicates for the given style.
 */
export function assignSlugs(
  headings: SlugInput[],
  linkStyle: LinkStyle
): string[] {
  if (linkStyle === "github") {
    const slugger = new GithubSlugger();
    return headings.map((h) => slugger.slug(h.rawText));
  }

  const used = new Set<string>();
  const nextSuffix = new Map<string, number>();
  return headings.map((h) => {
    const base = forgejoBase(h.source);
    let candidate = base;
    let n = nextSuffix.get(base) ?? 0;
    while (used.has(candidate)) {
      n++;
      candidate = `${base}-${n}`;
    }
    nextSuffix.set(base, n);
    used.add(candidate);
    return candidate;
  });
}
