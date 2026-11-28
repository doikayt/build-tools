import { describe, test, expect } from "vitest";
import { toMermaidMemberType } from "../../src/generators/toMermaidMemberType.js";

describe("toMermaidMemberType()", () => {
  test("text without braces is returned unchanged", () => {
    expect(toMermaidMemberType("Map<string, number[]>")).toBe(
      "Map<string, number[]>"
    );
    expect(toMermaidMemberType("(args: string[]) => Promise<number>")).toBe(
      "(args: string[]) => Promise<number>"
    );
  });

  test("an inline object type becomes object", () => {
    expect(
      toMermaidMemberType("Record<string, { value?: string; text: string }>")
    ).toBe("Record<string, object>");
  });

  test("nested object types collapse into one object", () => {
    expect(
      toMermaidMemberType(
        "{ left: { value: number }; right?: { value: number } }"
      )
    ).toBe("object");
  });

  test("several object types in one member each become object", () => {
    expect(toMermaidMemberType("{ a: 1 } | { b: 2 }")).toBe("object | object");
  });

  test("a template placeholder keeps its inner type in angle brackets", () => {
    expect(toMermaidMemberType("`prefix-${string}`")).toBe("`prefix-<string>`");
  });

  test("unbalanced braces are dropped so no brace is left", () => {
    expect(toMermaidMemberType("{ a: string")).not.toMatch(/[{}]/);
    expect(toMermaidMemberType("string }")).not.toMatch(/[{}]/);
  });
});
