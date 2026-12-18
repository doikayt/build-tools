import { unified } from "unified";
import remarkParse from "remark-parse";
import { visit } from "unist-util-visit";
import type { Heading } from "mdast";
import type { HeadingRecord } from "./types.js";
import { assignSlugs, DEFAULT_LINK_STYLE } from "./slug.js";
import type { LinkStyle } from "./slug.js";

function extractHeadingText(node: Heading): string {
  const parts: string[] = [];
  visit(node, (child) => {
    if (child.type === "text") parts.push(child.value);
    if (child.type === "inlineCode") parts.push(`\`${child.value}\``);
  });
  return parts.join("");
}

function extractHeadingSource(node: Heading, markdownText: string): string {
  const first = node.children[0]?.position?.start.offset;
  const last = node.children[node.children.length - 1]?.position?.end.offset;
  if (first === undefined || last === undefined) return "";
  return markdownText.slice(first, last);
}

export function parseHeadings(
  markdownText: string,
  options: { linkStyle?: LinkStyle } = {}
): HeadingRecord[] {
  const linkStyle = options.linkStyle ?? DEFAULT_LINK_STYLE;
  const tree = unified().use(remarkParse).parse(markdownText);
  const partial: Array<Omit<HeadingRecord, "slug" | "githubSlug">> = [];

  visit(tree, "heading", (node: Heading) => {
    partial.push({
      line: node.position?.start.line ?? 0,
      rawText: extractHeadingText(node),
      source: extractHeadingSource(node, markdownText),
      level: node.depth,
    });
  });

  const slugs = assignSlugs(partial, linkStyle);
  const githubSlugs =
    linkStyle === "github" ? slugs : assignSlugs(partial, "github");

  return partial.map((h, i) => ({
    ...h,
    slug: slugs[i],
    githubSlug: githubSlugs[i],
  }));
}
