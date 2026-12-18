import fs from "node:fs";
import path from "node:path";
import { isLinkStyle, LINK_STYLES } from "../markdown/slug.js";
import type { LinkStyle } from "../markdown/slug.js";

/**
 * Project-level defaults for the markdown tools, read from the
 * "markdownTools" key of package.json. Command-line flags override these.
 * Producer: package.json. Consumer: runCli (via parseStandardCli defaults).
 */
export interface MarkdownToolsConfig {
  linkStyle?: LinkStyle;
  ignoreLinks?: string[];
}

function validate(raw: unknown, file: string): MarkdownToolsConfig {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new Error(`${file}: "markdownTools" must be an object`);
  }
  const obj = raw as Record<string, unknown>;
  const result: MarkdownToolsConfig = {};

  if (obj.linkStyle !== undefined) {
    if (!isLinkStyle(obj.linkStyle)) {
      throw new Error(
        `${file}: markdownTools.linkStyle must be one of ${LINK_STYLES.join(
          ", "
        )}`
      );
    }
    result.linkStyle = obj.linkStyle;
  }

  if (obj.ignoreLinks !== undefined) {
    if (
      !Array.isArray(obj.ignoreLinks) ||
      !obj.ignoreLinks.every((x) => typeof x === "string")
    ) {
      throw new Error(
        `${file}: markdownTools.ignoreLinks must be an array of strings`
      );
    }
    result.ignoreLinks = obj.ignoreLinks;
  }

  return result;
}

/**
 * Walks up from startDir to the nearest package.json that has a
 * "markdownTools" key. Returns {} when none does.
 */
export function readMarkdownToolsConfig(startDir: string): MarkdownToolsConfig {
  let dir = path.resolve(startDir);

  for (;;) {
    const file = path.join(dir, "package.json");
    if (fs.existsSync(file)) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(fs.readFileSync(file, "utf-8"));
      } catch {
        parsed = undefined;
      }
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        "markdownTools" in parsed
      ) {
        return validate(
          (parsed as Record<string, unknown>).markdownTools,
          file
        );
      }
    }
    const parent = path.dirname(dir);
    if (parent === dir) return {};
    dir = parent;
  }
}
