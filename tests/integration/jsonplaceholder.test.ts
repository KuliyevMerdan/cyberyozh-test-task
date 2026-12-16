import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import {
  createComment,
  fetchComments,
  fetchPost,
  fetchPostsPage,
  UpstreamError,
} from "@/lib/api/jsonplaceholder";

import { API_URL } from "../msw/handlers";
import { server } from "../msw/server";

describe("fetchPostsPage", () => {
  it("returns a page of 12 posts with the total from X-Total-Count", async () => {
    const page = await fetchPostsPage(1);
    expect(page.posts).toHaveLength(12);
    expect(page.posts[0]?.id).toBe(1);
    expect(page).toMatchObject({ page: 1, total: 100, hasMore: true });
  });

  it("reports the last page", async () => {
    const page = await fetchPostsPage(9);
    expect(page.posts.map((p) => p.id)).toEqual([97, 98, 99, 100]);
    expect(page.hasMore).toBe(false);
  });

  it("rejects a payload that breaks the contract", async () => {
    server.use(http.get(`${API_URL}/posts`, () => HttpResponse.json([{ id: "oops" }])));
    await expect(fetchPostsPage(1)).rejects.toThrow(/unexpected payload/);
  });

  it("wraps network failures in UpstreamError", async () => {
    server.use(http.get(`${API_URL}/posts`, () => HttpResponse.error()));
    await expect(fetchPostsPage(1)).rejects.toBeInstanceOf(UpstreamError);
  });
});

describe("retries", () => {
  it("retries a transient failure of a read and then succeeds", async () => {
    let calls = 0;
    server.use(
      http.get(`${API_URL}/posts/:id`, () => {
        calls += 1;
        return calls === 1 ? HttpResponse.error() : undefined; // then fall through to the default
      }),
    );
    await expect(fetchPost(5)).resolves.toMatchObject({ id: 5 });
    expect(calls).toBe(2);
  });

  it("gives up after three attempts", async () => {
    let calls = 0;
    server.use(
      http.get(`${API_URL}/posts/:id/comments`, () => {
        calls += 1;
        return HttpResponse.json({}, { status: 503 });
      }),
    );
    await expect(fetchComments(1)).rejects.toMatchObject({ status: 503 });
    expect(calls).toBe(3);
  });

  it("does not retry what will not change: 4xx and contract violations", async () => {
    let calls = 0;
    server.use(
      http.get(`${API_URL}/posts`, () => {
        calls += 1;
        return HttpResponse.json([{ id: "oops" }]);
      }),
    );
    await expect(fetchPostsPage(1)).rejects.toThrow(/unexpected payload/);
    expect(calls).toBe(1);
  });

  it("never repeats a write", async () => {
    let calls = 0;
    server.use(
      http.post(`${API_URL}/posts/:id/comments`, () => {
        calls += 1;
        return HttpResponse.json({}, { status: 503 });
      }),
    );
    await expect(
      createComment(1, { name: "Ada", email: "ada@example.com", body: "Hello there" }),
    ).rejects.toMatchObject({ status: 503 });
    expect(calls).toBe(1);
  });
});

describe("fetchPost", () => {
  it("returns the post", async () => {
    await expect(fetchPost(5)).resolves.toMatchObject({ id: 5, title: "Post title 5" });
  });

  it("returns null for a missing post so the page can 404", async () => {
    await expect(fetchPost(101)).resolves.toBeNull();
  });

  it("does not hide server errors behind a 404", async () => {
    server.use(http.get(`${API_URL}/posts/:id`, () => HttpResponse.json({}, { status: 503 })));
    await expect(fetchPost(5)).rejects.toMatchObject({ name: "UpstreamError", status: 503 });
  });
});

describe("fetchComments", () => {
  it("returns comments of the post", async () => {
    const comments = await fetchComments(2);
    expect(comments).toHaveLength(5);
    expect(comments.every((c) => c.postId === 2)).toBe(true);
  });
});

describe("createComment", () => {
  it("posts JSON and normalises the echoed string postId", async () => {
    let received: unknown;
    server.use(
      http.post(`${API_URL}/posts/:id/comments`, async ({ request, params }) => {
        received = await request.json();
        return HttpResponse.json(
          { ...(received as object), postId: String(params.id), id: 501 },
          { status: 201 },
        );
      }),
    );

    const comment = await createComment(3, {
      name: "Ada",
      email: "ada@example.com",
      body: "Hello there",
    });

    expect(received).toEqual({
      name: "Ada",
      email: "ada@example.com",
      body: "Hello there",
      postId: 3,
    });
    expect(comment).toEqual({
      postId: 3,
      id: 501,
      name: "Ada",
      email: "ada@example.com",
      body: "Hello there",
    });
  });
});
