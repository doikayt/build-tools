import { describe, test, expect } from "vitest";
import fs from "node:fs";
import { parseHeadings } from "../../src/index.js";

const SANKARA =
  "What Happens When Marx and " +
  "[Thomas Sankara](https://en.wikipedia.org/wiki/Thomas_Sankara) Meet Amway?";
const SANKARA_FORGEJO =
  "what-happens-when-marx-and-thomas-sankara-https-en-wikipedia-org-" +
  "wiki-thomas_sankara-meet-amway";
const SANKARA_GITHUB = "what-happens-when-marx-and-thomas-sankara-meet-amway";

describe("parseHeadings — link style", () => {
  test("keeps the raw markdown source next to the plain-text rawText", () => {
    const [h] = parseHeadings(`## ${SANKARA}\n`);
    expect(h.source).toBe(SANKARA);
    expect(h.rawText).toBe(
      "What Happens When Marx and Thomas Sankara Meet Amway?"
    );
  });

  test("default style is forgejo", () => {
    const [h] = parseHeadings(`## ${SANKARA}\n`);
    expect(h.slug).toBe(SANKARA_FORGEJO);
  });

  test("github style slugs the rendered text", () => {
    const [h] = parseHeadings(`## ${SANKARA}\n`, { linkStyle: "github" });
    expect(h.slug).toBe(SANKARA_GITHUB);
  });

  test("githubSlug is always available for portability warnings", () => {
    const [h] = parseHeadings(`## ${SANKARA}\n`, { linkStyle: "forgejo" });
    expect(h.githubSlug).toBe(SANKARA_GITHUB);
  });

  test("source excludes the # marker and closing hashes", () => {
    const [h] = parseHeadings("###   Title with *em*   ###\n");
    expect(h.source).toBe("Title with *em*");
  });

  test("duplicate link headings are numbered consistently", () => {
    const md = "## See [A](https://x.org/a)\n\n## See [A](https://x.org/a)\n";
    const slugs = parseHeadings(md).map((h) => h.slug);
    expect(slugs).toEqual(["see-a-https-x-org-a", "see-a-https-x-org-a-1"]);
  });
});

describe("parseHeadings — real Forgejo ids, end to end through the parser", () => {
  for (const name of [
    "probe",
    "commons-hub-pattern",
    "non-profit-fund-raising-options",
    "reef-model",
  ]) {
    test(`${name}: markdown built from fixture sources parses to recorded ids`, () => {
      const url = new URL(`./fixtures/forgejo/${name}.json`, import.meta.url);
      const fx = JSON.parse(fs.readFileSync(url, "utf-8")) as {
        headings: Array<{ source: string; id: string }>;
      };
      const md = fx.headings.map((h) => `## ${h.source}\n`).join("\n");
      const parsed = parseHeadings(md, { linkStyle: "forgejo" });
      expect(parsed.map((h) => h.slug)).toEqual(fx.headings.map((h) => h.id));
    });
  }
});
