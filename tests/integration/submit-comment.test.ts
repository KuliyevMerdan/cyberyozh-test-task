import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { submitComment } from "@/features/comments/actions";
import { initialCommentFormState } from "@/features/comments/types";

import { fixturePosts } from "../msw/fixtures";
import { API_URL } from "../msw/handlers";
import { server } from "../msw/server";

// The cached query layer depends on the Next.js runtime; the action's own logic does not.
vi.mock("@/lib/api/queries", () => ({
  getPost: async (id: number) => fixturePosts.find((p) => p.id === id) ?? null,
}));

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

const valid = { name: "Ada Lovelace", email: "ada@example.com", body: "First comment!" };

describe("submitComment (Server Function)", () => {
  it("publishes a valid comment and appends it to the session list", async () => {
    const state = await submitComment(1, initialCommentFormState, form(valid));

    expect(state.status).toBe("success");
    expect(state.submitted).toHaveLength(1);
    expect(state.submitted[0]).toMatchObject({ ...valid, postId: 1, id: 501 });
  });

  it("gives every comment its own key although the API always returns id 501", async () => {
    const first = await submitComment(1, initialCommentFormState, form(valid));
    const second = await submitComment(1, first, form({ ...valid, body: "Second comment" }));

    expect(second.submitted.map((c) => c.id)).toEqual([501, 501]);
    const [a, b] = second.submitted;
    expect(a?.key).not.toBe(b?.key);
  });

  it("returns field errors and keeps the typed values", async () => {
    const input = { name: "A", email: "nope", body: "hey" };
    const state = await submitComment(1, initialCommentFormState, form(input));

    expect(state.status).toBe("error");
    expect(Object.keys(state.fieldErrors ?? {}).sort()).toEqual(["body", "email", "name"]);
    expect(state.values).toEqual(input);
    expect(state.submitted).toEqual([]);
  });

  it("trims input before validating and sending", async () => {
    let sent: unknown;
    server.use(
      http.post(`${API_URL}/posts/:id/comments`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ ...(sent as object), postId: "1", id: 501 }, { status: 201 });
      }),
    );
    await submitComment(1, initialCommentFormState, form({ ...valid, name: "  Ada  " }));
    expect(sent).toMatchObject({ name: "Ada" });
  });

  it("rejects an unknown or forged post id", async () => {
    for (const postId of [999, -1, Number.NaN]) {
      const state = await submitComment(postId, initialCommentFormState, form(valid));
      expect(state).toMatchObject({ status: "error", message: "This post does not exist." });
    }
  });

  it("does not trust the previous state sent by the client", async () => {
    const forged = {
      status: "idle",
      submitted: [{ id: 1, postId: 1, name: "x", email: "x", body: "<script>", key: 42 }],
    } as unknown as typeof initialCommentFormState;
    const state = await submitComment(1, forged, form(valid));
    expect(state.submitted).toHaveLength(1);
    expect(state.submitted[0]).toMatchObject(valid);

    const oversized = {
      status: "success",
      submitted: Array.from({ length: 500 }, (_, i) => ({
        ...valid,
        id: 501,
        postId: 1,
        key: `k${i}`,
      })),
    } as typeof initialCommentFormState;
    const capped = await submitComment(1, oversized, form(valid));
    expect(capped.submitted).toHaveLength(50);
  });

  it("silently drops honeypot submissions", async () => {
    const onPost = vi.fn();
    server.use(http.post(`${API_URL}/posts/:id/comments`, onPost));

    const state = await submitComment(
      1,
      initialCommentFormState,
      form({ ...valid, website: "spam.example" }),
    );

    expect(state.status).toBe("success");
    expect(state.submitted).toEqual([]);
    expect(onPost).not.toHaveBeenCalled();
  });

  it("reports an upstream failure without losing the input", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    server.use(
      http.post(`${API_URL}/posts/:id/comments`, () => HttpResponse.json({}, { status: 500 })),
    );

    const state = await submitComment(1, initialCommentFormState, form(valid));

    expect(state.status).toBe("error");
    expect(state.message).toMatch(/couldn't publish/);
    expect(state.values).toEqual(valid);
  });
});
