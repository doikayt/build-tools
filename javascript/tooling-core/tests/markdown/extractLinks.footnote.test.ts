import { describe, test, expect } from "vitest";
import { extractLinks } from "../../src/index.js";

const hrefs = (md: string): string[] =>
  extractLinks(md).links.map((l) => l.href);

describe("extractLinks — footnote definitions are not reference definitions", () => {
  test("a footnote whose body is a link yields the inner link only", () => {
    const md =
      "Text.[^1]\n\n[^1]: [example.org/abs/1](https://example.org/abs/1)\n";
    expect(extractLinks(md).links).toEqual([
      { href: "https://example.org/abs/1", line: 3, kind: "external" },
    ]);
  });

  test("a footnote whose body is a single bare word is not a link", () => {
    expect(hrefs("Text.[^1]\n\n[^1]: example.org\n")).toEqual([]);
  });

  test("a relative link in the footnote body is still collected", () => {
    const md = "Text.[^n]\n\n[^n]: [x](./missing.md#frag)\n";
    expect(extractLinks(md).links).toEqual([
      { href: "./missing.md#frag", line: 3, kind: "relative" },
    ]);
  });

  test("a fragment link in the footnote body is still collected", () => {
    expect(hrefs("Text.[^n]\n\n[^n]: [x](#nope)\n")).toEqual(["#nope"]);
  });

  test("line numbers stay absolute when the footnote is not on line 1", () => {
    const md = "a\n\nb\n\nc.[^1]\n\n[^1]: [x](./gone.md)\n";
    expect(extractLinks(md).links[0].line).toBe(7);
  });

  test("a prose footnote body is scanned as before", () => {
    expect(hrefs("T.[^1]\n\n[^1]: See [docs](./a.md) here.\n")).toEqual([
      "./a.md",
    ]);
  });

  test("a real reference definition is still a link", () => {
    expect(hrefs("Use [text][label].\n\n[label]: ./missing.md\n")).toEqual([
      "./missing.md",
    ]);
  });

  test("a footnote link inside a managed block is still skipped", () => {
    const md = "<!-- TOC:START -->\n[^1]: [x](./gone.md)\n<!-- TOC:END -->\n";
    expect(extractLinks(md).links).toEqual([]);
  });
});
