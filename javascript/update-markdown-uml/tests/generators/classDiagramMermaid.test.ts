import {
  describe,
  test,
  expect,
  beforeAll,
  beforeEach,
  afterEach,
} from "vitest";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { JSDOM } from "jsdom";
import { buildComponentClassDiagram } from "../../src/generators/buildComponentClassDiagram.js";

/**
 * These tests feed generated class diagrams through Mermaid's own parser. The generator copies
 * TypeScript type text into the diagram, so any type syntax that Mermaid's grammar rejects makes
 * the whole diagram fail to render on the page. A string check cannot find those cases in advance.
 */

type Parse = (text: string) => Promise<unknown>;
let parse: Parse;

beforeAll(async () => {
  // Mermaid expects a browser. A bare jsdom window is enough for parsing.
  const dom = new JSDOM("<!doctype html><html><body></body></html>");
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
  });
  const { default: mermaid } = await import("mermaid");
  parse = (text) => mermaid.parse(text);
}, 60_000);

let tmpDir: string;

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "class-diagram-mermaid-"));
});

afterEach(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

function write(name: string, content: string): void {
  fs.writeFileSync(path.join(tmpDir, name), content, "utf-8");
}

/** The Mermaid source inside the generated fenced block. */
function mermaidSource(diagram: string): string {
  const match = /```mermaid\n([\s\S]*?)\n```/.exec(diagram);
  if (!match?.[1]) throw new Error(`No mermaid block in:\n${diagram}`);
  return match[1];
}

describe("generated class diagrams parse with Mermaid", () => {
  test("the check detects a brace inside a class body", async () => {
    const bad =
      "classDiagram\n  class A {\n    +x Record<string, { v?: string }>\n  }";

    await expect(parse(bad)).rejects.toThrow();
  }, 60_000);

  test("a plain interface parses", async () => {
    write(
      "types.ts",
      "export interface Plain { name: string; count?: number }"
    );

    await expect(
      parse(mermaidSource(buildComponentClassDiagram(tmpDir)))
    ).resolves.toBeDefined();
  }, 60_000);

  test("an interface whose members use awkward type syntax parses", async () => {
    write(
      "types.ts",
      [
        'import type { ParseArgsConfig } from "node:util";',
        "export interface Command {",
        '  options?: NonNullable<ParseArgsConfig["options"]>;',
        "  optionHelp?: Record<string, { value?: string; text: string }>;",
        "  run: (args: string[], io: unknown) => Promise<number>;",
        "}",
        "export interface Awkward {",
        "  nested: { left: { value: number }; right?: { value: number } };",
        "  union: 'a' | 'b' | 'c';",
        "  tuple: [string, number];",
        "  readonlyList: readonly string[];",
        "  map: Map<string, number[]>;",
        "  template: `prefix-${string}`;",
        "  callback(cb: (error: Error | null, value?: string) => void): void;",
        "}",
      ].join("\n")
    );

    await expect(
      parse(mermaidSource(buildComponentClassDiagram(tmpDir)))
    ).resolves.toBeDefined();
  }, 60_000);

  test("a class whose properties use inline object types parses", async () => {
    write(
      "box.ts",
      [
        "export class Box {",
        "  public size: { width: number; height: number } = { width: 0, height: 0 };",
        "  private cache: Map<string, { hits: number }> = new Map();",
        "}",
      ].join("\n")
    );

    await expect(
      parse(mermaidSource(buildComponentClassDiagram(tmpDir)))
    ).resolves.toBeDefined();
  }, 60_000);
});
