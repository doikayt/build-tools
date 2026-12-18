import GithubSlugger from "github-slugger";

/**
 * Converts a heading's raw text to a GitHub-style anchor slug.
 *
 * Prefer assignSlugs (slug.ts), the single slug function that also handles
 * the Forgejo style; this helper remains for callers that hold a slugger.
 *
 * A new GithubSlugger instance must be passed per document so that
 * duplicate-heading counters are scoped correctly to that document.
 */
export function slugHeading(rawText: string, slugger: GithubSlugger): string {
  return slugger.slug(rawText);
}
