import type {
  LinkRecord,
  HeadingRecord,
  LinkValidationError,
  LinkValidationWarning,
} from "./types.js";
import type { LinkStyle } from "./slug.js";
import { resolveFragment, portabilityWarning } from "./fragmentTargets.js";

/**
 * Validates a fragment-only link (e.g. #my-heading) against the headings
 * (and explicit anchors) of the current file.
 *
 * Pure function — no I/O. Headings must already carry slugs for the style in
 * use (see parseHeadings).
 */
export function validateFragmentLink(
  sourceFilePath: string,
  link: LinkRecord,
  headings: HeadingRecord[],
  anchors: string[] = []
): LinkValidationError | null {
  return checkFragmentLink(sourceFilePath, link, headings, anchors, "github")
    .error;
}

/** Like validateFragmentLink, also reporting a GitHub portability warning. */
export function checkFragmentLink(
  sourceFilePath: string,
  link: LinkRecord,
  headings: HeadingRecord[],
  anchors: string[],
  linkStyle: LinkStyle
): {
  error: LinkValidationError | null;
  warning: LinkValidationWarning | null;
} {
  const fragment = link.href.slice(1);
  const resolution = resolveFragment(fragment, headings, anchors, linkStyle);

  if (resolution === "missing") {
    return {
      error: {
        file: sourceFilePath,
        line: link.line,
        link: link.href,
        reason: "anchor not found in current file",
      },
      warning: null,
    };
  }

  return {
    error: null,
    warning:
      resolution === "valid-not-on-github"
        ? portabilityWarning(sourceFilePath, link, fragment, headings)
        : null,
  };
}
