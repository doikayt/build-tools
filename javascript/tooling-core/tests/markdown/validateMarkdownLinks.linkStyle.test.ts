import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { validateMarkdownLinks, runLinkValidation } from "../../src/index.js";
import type { RunConfig } from "../../src/index.js";

const SANKARA_H =
  "## Marx and [Thomas Sankara](https://en.wikipedia.org/wiki/Thomas_Sankara) Meet";
const SANKARA_FORGEJO =
  "marx-and-thomas-sankara-https-en-wikipedia-org-wiki-thomas_sankara-meet";
const SANKARA_GITHUB = "marx-and-thomas-sankara-meet";

let tmpDir: string;

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "link-style-"));
  process.exitCode = undefined;
});

afterEach(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  process.exitCode = undefined;
});

function write(name: string, lines: string[]): string {
  const p = path.join(tmpDir, name);
  fs.writeFileSync(p, lines.join("\n") + "\n", "utf-8");
  return p;
}

const noNet = { validateExternal: false };

describe("fragment links — forgejo is the default style", () => {
  test("link to the raw-source slug is valid, with a GitHub portability warning", async () => {
    const f = write("a.md", [SANKARA_H, "", `[x](#${SANKARA_FORGEJO})`]);
    const r = await validateMarkdownLinks(f, noNet);
    expect(r.errors).toEqual([]);
    expect(r.warnings).toHaveLength(1);
    expect(r.warnings[0].reason).toMatch(/GitHub/);
    expect(r.warnings[0].link).toBe(`#${SANKARA_FORGEJO}`);
  });

  test("link to the rendered-text slug is an error under forgejo", async () => {
    const f = write("a.md", [SANKARA_H, "", `[x](#${SANKARA_GITHUB})`]);
    const r = await validateMarkdownLinks(f, noNet);
    expect(r.errors).toHaveLength(1);
    expect(r.errors[0].reason).toBe("anchor not found in current file");
  });

  test("under github style the rendered-text slug is valid and the other is not", async () => {
    const f = write("a.md", [
      SANKARA_H,
      "",
      `[ok](#${SANKARA_GITHUB})`,
      `[bad](#${SANKARA_FORGEJO})`,
    ]);
    const r = await validateMarkdownLinks(f, { ...noNet, linkStyle: "github" });
    expect(r.errors.map((e) => e.link)).toEqual([`#${SANKARA_FORGEJO}`]);
    expect(r.warnings).toEqual([]);
  });

  test("plain headings produce no portability warning", async () => {
    const f = write("a.md", ["## Plain Heading", "", "[x](#plain-heading)"]);
    const r = await validateMarkdownLinks(f, noNet);
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual([]);
  });

  test("heading numbering follows forgejo for duplicates", async () => {
    const f = write("a.md", ["## Dup", "", "## Dup", "", "[x](#dup-1)"]);
    const r = await validateMarkdownLinks(f, noNet);
    expect(r.errors).toEqual([]);
  });
});

describe("relative links with fragments use the same slugs", () => {
  test("file.md#raw-source-slug is valid with a warning; the other slug errors", async () => {
    write("target.md", [SANKARA_H]);
    const f = write("a.md", [
      `[ok](./target.md#${SANKARA_FORGEJO})`,
      `[bad](./target.md#${SANKARA_GITHUB})`,
    ]);
    const r = await validateMarkdownLinks(f, noNet);
    expect(r.errors).toHaveLength(1);
    expect(r.errors[0].link).toBe(`./target.md#${SANKARA_GITHUB}`);
    expect(r.errors[0].reason).toBe("anchor not found in target file");
    expect(r.warnings).toHaveLength(1);
    expect(r.warnings[0].link).toBe(`./target.md#${SANKARA_FORGEJO}`);
  });

  test("duplicate headings in the target are numbered, not re-slugged fresh", async () => {
    write("target.md", ["## Dup", "", "## Dup"]);
    const f = write("a.md", ["[x](./target.md#dup-1)"]);
    const r = await validateMarkdownLinks(f, noNet);
    expect(r.errors).toEqual([]);
  });
});

describe("explicit anchors", () => {
  test("<a id> and <a name> are valid fragment targets", async () => {
    const f = write("a.md", [
      '<a id="by-id"></a>',
      '<a name="by-name"></a>',
      "",
      "[1](#by-id) [2](#by-name)",
    ]);
    const r = await validateMarkdownLinks(f, noNet);
    expect(r.errors).toEqual([]);
  });

  test("explicit anchors in another file are valid targets", async () => {
    write("target.md", ["# T", "", '<a id="deep"></a>']);
    const f = write("a.md", ["[x](./target.md#deep)"]);
    const r = await validateMarkdownLinks(f, noNet);
    expect(r.errors).toEqual([]);
  });

  test("an anchor shown inside a code fence is not a target", async () => {
    const f = write("a.md", [
      "```html",
      '<a id="fake"></a>',
      "```",
      "",
      "[x](#fake)",
    ]);
    const r = await validateMarkdownLinks(f, noNet);
    expect(r.errors).toHaveLength(1);
  });

  test("an unknown fragment is still an error", async () => {
    const f = write("a.md", ['<a id="real"></a>', "", "[x](#nope)"]);
    const r = await validateMarkdownLinks(f, noNet);
    expect(r.errors).toHaveLength(1);
  });
});

describe("external link ignore list", () => {
  function stubFetchFailing(): ReturnType<typeof vi.fn> {
    const fn = vi.fn().mockRejectedValue(new Error("ENOTFOUND"));
    vi.stubGlobal("fetch", fn);
    return fn;
  }

  test("baseline: an unreachable external link is an error", async () => {
    stubFetchFailing();
    const f = write("a.md", ["[x](https://private.example.org/page)"]);
    const r = await validateMarkdownLinks(f, { validateExternal: true });
    expect(r.errors).toHaveLength(1);
  });

  test("a domain entry skips that host and its subdomains", async () => {
    const fetchFn = stubFetchFailing();
    const f = write("a.md", [
      "[x](https://private.example.org/page)",
      "[y](https://wiki.private.example.org/page)",
    ]);
    const r = await validateMarkdownLinks(f, {
      validateExternal: true,
      ignoreLinks: ["private.example.org"],
    });
    expect(r.errors).toEqual([]);
    expect(fetchFn).not.toHaveBeenCalled();
    expect(r.skippedCount).toBe(2);
  });

  test("a full-URL entry skips only URLs starting with it", async () => {
    stubFetchFailing();
    const f = write("a.md", [
      "[x](https://github.com/doikayt/admin)",
      "[y](https://github.com/doikayt/admin/blob/main/x.md)",
      "[z](https://github.com/doikayt/other)",
    ]);
    const r = await validateMarkdownLinks(f, {
      validateExternal: true,
      ignoreLinks: ["https://github.com/doikayt/admin"],
    });
    expect(r.errors.map((e) => e.link)).toEqual([
      "https://github.com/doikayt/other",
    ]);
  });

  test("a lookalike domain is not ignored", async () => {
    stubFetchFailing();
    const f = write("a.md", ["[x](https://notprivate.example.org/page)"]);
    const r = await validateMarkdownLinks(f, {
      validateExternal: true,
      ignoreLinks: ["private.example.org"],
    });
    expect(r.errors).toHaveLength(1);
  });
});

describe("runLinkValidation — warnings never fail the run", () => {
  const config: RunConfig = {
    runMode: "check",
    mode: "single",
    verbose: false,
    quiet: false,
    debug: false,
    exclude: [],
    validateExternalLinks: false,
    linkTimeoutMs: 3000,
    linkStyle: "forgejo",
    ignoreLinks: [],
  };

  test("portability warning is printed and exit code stays unset", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const f = write("a.md", [SANKARA_H, "", `[x](#${SANKARA_FORGEJO})`]);
    await runLinkValidation([f], config);
    expect(process.exitCode).toBeUndefined();
    expect(log.mock.calls.map((c) => String(c[0])).join("\n")).toMatch(
      /Link warning.*GitHub/s
    );
  });

  test("a broken forgejo anchor sets exit code 1", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const f = write("a.md", [SANKARA_H, "", `[x](#${SANKARA_GITHUB})`]);
    await runLinkValidation([f], config);
    expect(process.exitCode).toBe(1);
  });

  test("config.linkStyle github is honoured", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const f = write("a.md", [SANKARA_H, "", `[x](#${SANKARA_GITHUB})`]);
    await runLinkValidation([f], { ...config, linkStyle: "github" });
    expect(process.exitCode).toBeUndefined();
  });
});
