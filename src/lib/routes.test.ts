import { describe, expect, it } from "vitest";

import { parsePageParam, parsePostId, routes } from "./routes";

describe("routes", () => {
  it("builds the public URLs required by the task", () => {
    expect(routes.post(7)).toBe("/post-7");
    expect(routes.postComments(7)).toBe("/post-7-comments");
  });

  it("omits ?page for the first page of the feed", () => {
    expect(routes.home()).toBe("/");
    expect(routes.home(1)).toBe("/");
    expect(routes.home(3)).toBe("/?page=3");
  });
});

describe("parsePostId", () => {
  it.each([
    ["1", 1],
    ["42", 42],
    ["100", 100],
  ])("accepts %s", (raw, id) => {
    expect(parsePostId(raw)).toEqual({ id, canonical: true });
  });

  it("flags zero-padded ids as non-canonical so the page can redirect", () => {
    expect(parsePostId("007")).toEqual({ id: 7, canonical: false });
  });

  it.each(["", "0", "000", "-1", "1.5", "1e3", "abc", " 1", "12abc", "99999999999999999999"])(
    "rejects %j",
    (raw) => {
      expect(parsePostId(raw)).toBeNull();
    },
  );
});

describe("parsePageParam", () => {
  it.each([
    [undefined, 1],
    ["", 1],
    ["2", 2],
    [["4", "5"], 4],
    ["0", 1],
    ["-2", 1],
    ["two", 1],
    ["1.5", 1],
  ] as const)("parses %j as %d", (raw, page) => {
    expect(parsePageParam(raw as string | string[] | undefined)).toBe(page);
  });
});
