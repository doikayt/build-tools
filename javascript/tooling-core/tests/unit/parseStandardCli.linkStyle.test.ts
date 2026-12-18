import { describe, test, expect } from "vitest";
import { parseStandardCli } from "../../src/cli/parseStandardCli.js";

describe("parseStandardCli — --link-style", () => {
  test("defaults to forgejo", () => {
    expect(parseStandardCli([]).config.linkStyle).toBe("forgejo");
  });

  test("--link-style github", () => {
    const r = parseStandardCli(["--link-style", "github"]);
    expect(r.config.linkStyle).toBe("github");
    expect(r.passthrough).toHaveLength(0);
  });

  test("--link-style forgejo", () => {
    expect(parseStandardCli(["--link-style", "forgejo"]).config.linkStyle).toBe(
      "forgejo"
    );
  });

  test("rejects an unknown style, naming the valid ones", () => {
    expect(() => parseStandardCli(["--link-style", "gitlab"])).toThrow(
      /github.*forgejo|forgejo.*github/
    );
  });

  test("requires a value", () => {
    expect(() => parseStandardCli(["--link-style"])).toThrow(/--link-style/);
    expect(() => parseStandardCli(["--link-style", "--check"])).toThrow(
      /--link-style/
    );
  });

  test("a project-config default is used when the flag is absent", () => {
    const r = parseStandardCli([], undefined, { linkStyle: "github" });
    expect(r.config.linkStyle).toBe("github");
  });

  test("the flag overrides the project-config default", () => {
    const r = parseStandardCli(["--link-style", "forgejo"], undefined, {
      linkStyle: "github",
    });
    expect(r.config.linkStyle).toBe("forgejo");
  });
});

describe("parseStandardCli — --ignore-link", () => {
  test("defaults to an empty list", () => {
    expect(parseStandardCli([]).config.ignoreLinks).toEqual([]);
  });

  test("is repeatable and keeps order", () => {
    const r = parseStandardCli([
      "--ignore-link",
      "wiki.example.org",
      "--ignore-link",
      "https://github.com/doikayt/admin",
    ]);
    expect(r.config.ignoreLinks).toEqual([
      "wiki.example.org",
      "https://github.com/doikayt/admin",
    ]);
    expect(r.passthrough).toHaveLength(0);
  });

  test("requires a value", () => {
    expect(() => parseStandardCli(["--ignore-link"])).toThrow(/--ignore-link/);
  });

  test("CLI entries are added to project-config entries", () => {
    const r = parseStandardCli(["--ignore-link", "b.org"], undefined, {
      ignoreLinks: ["a.org"],
    });
    expect(r.config.ignoreLinks).toEqual(["a.org", "b.org"]);
  });

  test("--no-external-link-check still works alongside", () => {
    const r = parseStandardCli(["-n", "--ignore-link", "a.org"]);
    expect(r.config.validateExternalLinks).toBe(false);
  });
});
