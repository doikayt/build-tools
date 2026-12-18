import { unified } from "unified";
import remarkParse from "remark-parse";
import { visit } from "unist-util-visit";

const ANCHOR_RE = /<a\s[^>]*?\b(?:id|name)\s*=\s*(?:"([^"]+)"|'([^']+)')/gi;

/**
 * Returns explicit anchor targets (<a id="x"> and <a name="x">) found in raw
 * HTML of the document. HTML shown inside code blocks or code spans is not
 * HTML in the syntax tree, so it is not counted.
 */
export function extractAnchors(markdownText: string): string[] {
  const tree = unified().use(remarkParse).parse(markdownText);
  const anchors: string[] = [];
  visit(tree, "html", (node: { value: string }) => {
    for (const m of node.value.matchAll(ANCHOR_RE)) {
      anchors.push(m[1] ?? m[2]);
    }
  });
  return anchors;
}
