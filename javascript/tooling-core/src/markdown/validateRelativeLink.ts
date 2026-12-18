import fs from "node:fs";
import path from "node:path";
import { parseHeadings } from "./parseHeadings.js";
import { extractAnchors } from "./extractAnchors.js";
import { resolveFragment, portabilityWarning } from "./fragmentTargets.js";
import { DEFAULT_LINK_STYLE } from "./slug.js";
import type { LinkStyle } from "./slug.js";
import type {
  LinkRecord,
  LinkValidationError,
  LinkValidationWarning,
} from "./types.js";

/**
 * Validates a relative file link, including optional anchor fragment.
 *
 * Resolves the target path relative to the source file's directory.
 * If a fragment is present, reads the target file and validates the anchor
 * against its headings.
 *
 * Returns null if the link is valid; otherwise returns a LinkValidationError
 * object describing the file, line, href, and reason for failure.
 */
export function validateRelativeLink(
  sourceFilePath: string,
  link: LinkRecord,
  options: { linkStyle?: LinkStyle } = {}
): LinkValidationError | null {
  return checkRelativeLink(sourceFilePath, link, options).error;
}

/** Like validateRelativeLink, also reporting a GitHub portability warning. */
export function checkRelativeLink(
  sourceFilePath: string,
  link: LinkRecord,
  options: { linkStyle?: LinkStyle } = {}
): {
  error: LinkValidationError | null;
  warning: LinkValidationWarning | null;
} {
  const linkStyle = options.linkStyle ?? DEFAULT_LINK_STYLE;
  const fail = (
    reason: string
  ): { error: LinkValidationError; warning: null } => ({
    error: {
      file: sourceFilePath,
      line: link.line,
      link: link.href,
      reason: reason,
    },
    warning: null,
  });
  const sourceDir = path.dirname(sourceFilePath);

  const [filePart, fragment] = link.href.split("#");

  const targetPath = path.resolve(sourceDir, filePart);

  if (!fs.existsSync(targetPath)) {
    return fail("file not found");
  }

  if (fragment === undefined) {
    return { error: null, warning: null };
  }

  if (fragment === "") {
    return fail("empty anchor fragment — trailing '#' with no slug");
  }

  let targetContent: string;

  try {
    targetContent = fs.readFileSync(targetPath, "utf-8");
  } catch {
    return fail("could not read target file");
  }

  // Use the slugs assigned by parseHeadings (duplicates numbered once, for
  // the style in use) — never re-slug rawText.
  const headings = parseHeadings(targetContent, { linkStyle: linkStyle });
  const anchors = extractAnchors(targetContent);
  const resolution = resolveFragment(fragment, headings, anchors, linkStyle);

  if (resolution === "missing") {
    return fail("anchor not found in target file");
  }

  return {
    error: null,
    warning:
      resolution === "valid-not-on-github"
        ? portabilityWarning(sourceFilePath, link, fragment, headings)
        : null,
  };
}
