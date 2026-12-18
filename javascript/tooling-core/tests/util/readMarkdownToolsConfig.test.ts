import { describe, test, expect, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { readMarkdownToolsConfig } from "../../src/index.js";

let root: string;

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "mdtools-cfg-"));
});

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

function pkg(dir: string, body: unknown): void {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify(body));
}

describe("readMarkdownToolsConfig()", () => {
  test("returns {} when no package.json has a markdownTools key", () => {
    pkg(root, { name: "x" });
    expect(readMarkdownToolsConfig(root)).toEqual({});
  });

  test("reads linkStyle and ignoreLinks from package.json", () => {
    pkg(root, {
      markdownTools: { linkStyle: "github", ignoreLinks: ["a.org"] },
    });
    expect(readMarkdownToolsConfig(root)).toEqual({
      linkStyle: "github",
      ignoreLinks: ["a.org"],
    });
  });

  test("walks up from a subdirectory to the nearest package.json with the key", () => {
    pkg(root, { markdownTools: { linkStyle: "github" } });
    const sub = path.join(root, "docs", "deep");
    fs.mkdirSync(sub, { recursive: true });
    expect(readMarkdownToolsConfig(sub)).toEqual({ linkStyle: "github" });
  });

  test("a nearer package.json without the key does not hide an outer one", () => {
    pkg(root, { markdownTools: { linkStyle: "github" } });
    const inner = path.join(root, "packages", "p");
    pkg(inner, { name: "p" });
    expect(readMarkdownToolsConfig(inner)).toEqual({ linkStyle: "github" });
  });

  test("rejects an invalid linkStyle", () => {
    pkg(root, { markdownTools: { linkStyle: "gitlab" } });
    expect(() => readMarkdownToolsConfig(root)).toThrow(/linkStyle/);
  });

  test("rejects ignoreLinks that is not a string array", () => {
    pkg(root, { markdownTools: { ignoreLinks: "a.org" } });
    expect(() => readMarkdownToolsConfig(root)).toThrow(/ignoreLinks/);
  });
});
