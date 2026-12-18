import { describe, test, expect } from "vitest";
import fs from "node:fs";
import { assignSlugs } from "../../src/index.js";

// Fixtures: heading source -> id, captured from real Forgejo output
// (see header of each JSON file for the Forgejo version).
interface Fixture {
  forgejoVersion: string;
  headings: Array<{ source: string; id: string }>;
}

function loadFixture(name: string): Fixture {
  const url = new URL(`./fixtures/forgejo/${name}.json`, import.meta.url);
  return JSON.parse(fs.readFileSync(url, "utf-8")) as Fixture;
}

describe("assignSlugs — forgejo style, fixtures from real Forgejo output", () => {
  for (const name of [
    "probe",
    "commons-hub-pattern",
    "non-profit-fund-raising-options",
    "reef-model",
  ]) {
    test(`${name}: every heading source maps to the recorded id`, () => {
      const fixture = loadFixture(name);
      expect(fixture.forgejoVersion).toMatch(/^Forgejo /);
      const input = fixture.headings.map((h) => ({
        rawText: h.source,
        source: h.source,
      }));
      expect(assignSlugs(input, "forgejo")).toEqual(
        fixture.headings.map((h) => h.id)
      );
    });
  }
});

describe("assignSlugs — forgejo style, rules", () => {
  const one = (source: string, rawText = source): string =>
    assignSlugs([{ rawText: rawText, source: source }], "forgejo")[0];

  test("slugs the raw source, link URL included, not the rendered text", () => {
    expect(
      one(
        "Marx and [Sankara](https://a.org/Thomas_Sankara) Meet",
        "Marx and Sankara Meet"
      )
    ).toBe("marx-and-sankara-https-a-org-thomas_sankara-meet");
  });

  test("a run of non-alphanumerics becomes one hyphen; ends are trimmed", () => {
    expect(one("  -- A.3  Founder -- labor?! ")).toBe("a-3-founder-labor");
  });

  test("underscores are kept, non-ASCII letters are kept and lowercased", () => {
    expect(one("Snake_case ÜBER")).toBe("snake_case-über");
  });

  test("duplicates are numbered -1, -2 in document order", () => {
    const h = [1, 2, 3].map(() => ({ rawText: "Dup", source: "Dup" }));
    expect(assignSlugs(h, "forgejo")).toEqual(["dup", "dup-1", "dup-2"]);
  });
});

describe("assignSlugs — github style is unchanged github-slugger behaviour", () => {
  test("slugs rawText (not source) and numbers duplicates", () => {
    const h = [
      {
        rawText: "Thomas Sankara Meet",
        source: "[Thomas Sankara](https://x.org) Meet",
      },
      {
        rawText: "Thomas Sankara Meet",
        source: "[Thomas Sankara](https://x.org) Meet",
      },
      {
        rawText: "Why `dist/` Must Be Present",
        source: "Why `dist/` Must Be Present",
      },
      { rawText: "A.3 Founder labor", source: "A.3 Founder labor" },
    ];
    expect(assignSlugs(h, "github")).toEqual([
      "thomas-sankara-meet",
      "thomas-sankara-meet-1",
      "why-dist-must-be-present",
      "a3-founder-labor",
    ]);
  });
});
