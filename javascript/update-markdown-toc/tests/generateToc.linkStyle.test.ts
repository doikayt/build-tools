import { describe, test, expect, afterEach } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { validateMarkdownLinks } from "@doikayt/tooling-core";
import { generateTOC } from "../src/engine/generateToc.js";

const DOC = [
  "<!-- TOC:START -->",
  "<!-- TOC:END -->",
  "",
  "# Title",
  "",
  "## What Happens When Marx and [Thomas Sankara](https://en.wikipedia.org/wiki/Thomas_Sankara) Meet Amway?",
  "",
  "## 2. Governance layer -- three mechanisms",
  "",
  "## Same",
  "",
  "## Same",
  "",
].join("\n");

const SANKARA_FORGEJO =
  "what-happens-when-marx-and-thomas-sankara-https-en-wikipedia-org-wiki-thomas_sankara-meet-amway";
const SANKARA_GITHUB = "what-happens-when-marx-and-thomas-sankara-meet-amway";

function tocLines(out: string): string[] {
  const s = out.indexOf("<!-- TOC:START -->") + "<!-- TOC:START -->".length;
  const e = out.indexOf("<!-- TOC:END -->");
  return out
    .slice(s, e)
    .split("\n")
    .filter((l) => l.trim() !== "");
}

describe("generateTOC — link style", () => {
  test("default is forgejo: link heading label is plain text, anchor is the raw-source slug", () => {
    const lines = tocLines(generateTOC(DOC));
    expect(lines[1]).toBe(
      `  - [What Happens When Marx and Thomas Sankara Meet Amway?](#${SANKARA_FORGEJO})`
    );
  });

  test("forgejo numbering and punctuation", () => {
    const lines = tocLines(generateTOC(DOC, { linkStyle: "forgejo" }));
    expect(lines[2]).toBe(
      "  - [2. Governance layer -- three mechanisms](#2-governance-layer-three-mechanisms)"
    );
    expect(lines.slice(3)).toEqual([
      "  - [Same](#same)",
      "  - [Same](#same-1)",
    ]);
  });

  test("github style keeps the rendered-text slug", () => {
    const lines = tocLines(generateTOC(DOC, { linkStyle: "github" }));
    expect(lines[1]).toContain(`(#${SANKARA_GITHUB})`);
    expect(lines[2]).toContain("(#2-governance-layer----three-mechanisms)");
  });
});

describe("generateTOC output is accepted by the link checker (same slugs)", () => {
  let dir: string | undefined;
  afterEach(() => {
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
    dir = undefined;
  });

  for (const linkStyle of ["forgejo", "github"] as const) {
    test(`${linkStyle}: every TOC link resolves when checked in ${linkStyle} style`, async () => {
      const out = generateTOC(DOC, { linkStyle: linkStyle });
      // Links inside the managed block are skipped by the checker, so
      // copy the TOC lines outside the markers to actually check them.
      const flattened = out
        .replace("<!-- TOC:START -->", "")
        .replace("<!-- TOC:END -->", "");
      dir = fs.mkdtempSync(path.join(os.tmpdir(), "toc-agree-"));
      const file = path.join(dir, "doc.md");
      fs.writeFileSync(file, flattened, "utf-8");
      const r = await validateMarkdownLinks(file, {
        validateExternal: false,
        linkStyle: linkStyle,
      });
      expect(r.errors).toEqual([]);
      expect(r.validatedCount).toBe(5);
    });
  }
});
