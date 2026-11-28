/**
 * Rewrites TypeScript type text so that it can sit in a Mermaid classDiagram member line.
 *
 * Mermaid's classDiagram grammar reads a brace inside a class body as the start of a nested body,
 * so an inline object type such as `{ value?: string }` makes the whole diagram fail to parse.
 * Each balanced brace group becomes `object`. A template placeholder `${X}` becomes `<X>`, because
 * its braces would fail in the same way. The diagram is a summary, so the loss of detail is
 * accepted, and the source keeps the full type.
 *
 * @param typeText Type text as written in the source, such as `Record<string, { text: string }>`.
 * @returns The text with no `{` or `}`. Text without braces is returned unchanged.
 */
export function toMermaidMemberType(typeText: string): string {
  let out = "";
  let i = 0;
  while (i < typeText.length) {
    const ch = typeText[i];
    const isPlaceholder = ch === "$" && typeText[i + 1] === "{";
    if (isPlaceholder || ch === "{") {
      const open = isPlaceholder ? i + 1 : i;
      const close = matchingBrace(typeText, open);
      if (close === -1) {
        // Unbalanced text: drop the brace itself and keep going.
        i = open + 1;
        continue;
      }
      out += isPlaceholder
        ? `<${toMermaidMemberType(typeText.slice(open + 1, close))}>`
        : "object";
      i = close + 1;
      continue;
    }
    if (ch === "}") {
      i += 1;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

/** The index of the brace that closes the one at `open`, or -1 when there is none. */
function matchingBrace(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === "{") depth += 1;
    else if (text[i] === "}") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}
