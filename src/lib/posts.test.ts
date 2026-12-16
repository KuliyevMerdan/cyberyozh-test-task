import { describe, expect, it } from "vitest";

import { toParagraphs, toPreview, toSnippet, toTitle } from "./posts";

describe("toSnippet", () => {
  it("keeps short text as is, with line breaks collapsed", () => {
    expect(toSnippet("quia et\nsuscipit  recusandae", 120)).toBe("quia et suscipit recusandae");
  });

  it("cuts at a word boundary and adds an ellipsis", () => {
    const snippet = toSnippet("alpha beta gamma delta epsilon", 14);
    expect(snippet).toBe("alpha beta…");
    expect(snippet.length).toBeLessThanOrEqual(15);
  });

  it("drops trailing punctuation before the ellipsis", () => {
    expect(toSnippet("alpha beta, gamma delta", 12)).toBe("alpha beta…");
  });

  it("hard-cuts a single very long word", () => {
    expect(toSnippet("a".repeat(50), 10)).toBe(`${"a".repeat(10)}…`);
  });
});

describe("toTitle / toParagraphs", () => {
  it("capitalises the first letter", () => {
    expect(toTitle(" sunt aut facere ")).toBe("Sunt aut facere");
  });

  it("splits a body into capitalised paragraphs", () => {
    expect(toParagraphs("first line\n\nsecond line\n")).toEqual(["First line", "Second line"]);
  });
});

describe("toPreview", () => {
  it("maps a post to the fields a card needs", () => {
    expect(toPreview({ id: 1, userId: 2, title: "hello world", body: "short body" })).toEqual({
      id: 1,
      userId: 2,
      title: "Hello world",
      snippet: "short body",
    });
  });
});
