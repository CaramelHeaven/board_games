import { describe, expect, it } from "vitest";
import { LOCALES } from "./types";
import { format, ui, type UiKey } from "./ui";

const placeholders = (template: string) =>
  [...template.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

describe("ui strings", () => {
  const keys = Object.keys(ui) as UiKey[];

  it.each(keys)("%s is translated into every locale", (key) => {
    for (const locale of LOCALES) {
      expect(ui[key][locale].trim(), `${key} / ${locale}`).not.toBe("");
    }
  });

  it.each(keys)("%s uses the same placeholders in every locale", (key) => {
    const expected = placeholders(ui[key].en);
    for (const locale of LOCALES) {
      expect(placeholders(ui[key][locale]), `${key} / ${locale}`).toEqual(
        expected,
      );
    }
  });
});

describe("format", () => {
  it("substitutes every placeholder", () => {
    expect(format("{label}, player {n}", { label: "Money", n: 2 })).toBe(
      "Money, player 2",
    );
  });

  it("substitutes a placeholder that occurs more than once", () => {
    expect(format("{n} + {n}", { n: 1 })).toBe("1 + 1");
  });

  it("leaves unknown placeholders alone and ignores extra values", () => {
    expect(format("{a} {b}", { a: "x", c: "z" })).toBe("x {b}");
  });

  it("does not treat substituted text as a template", () => {
    expect(format("{a}{b}", { a: "{b}", b: "!" })).toBe("{b}!");
  });
});
