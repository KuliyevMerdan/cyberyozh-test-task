import "server-only";

import { z } from "zod";

import { POSTS_PER_PAGE } from "@/lib/routes";

import { type Comment, commentSchema, type NewComment, type Post, postSchema } from "./schemas";

/*
 * Thin typed client for jsonplaceholder. Plain functions without caching, so they are easy
 * to test against MSW; caching policy lives one level up, in ./queries.ts.
 * `server-only` makes an accidental import from a Client Component a build error:
 * the browser never talks to the upstream API directly.
 */

const DEFAULT_BASE_URL = "https://jsonplaceholder.typicode.com";
const TIMEOUT_MS = 8_000;

function baseUrl() {
  return process.env.JSONPLACEHOLDER_URL ?? DEFAULT_BASE_URL;
}

export class UpstreamError extends Error {
  readonly status: number | undefined;

  constructor(message: string, options: { status?: number; cause?: unknown } = {}) {
    super(message, { cause: options.cause });
    this.name = "UpstreamError";
    this.status = options.status;
  }
}

/*
 * Reads are idempotent, so a GET that fails with a network error, a timeout, 429 or 5xx is retried
 * twice with a short pause. Writes are never retried: a repeated POST could publish a comment twice.
 * Contract violations and 4xx are not transient and fail at once.
 */
const RETRY_DELAYS_MS = process.env.NODE_ENV === "test" ? [0, 0] : [300, 1000];

function isTransient(error: unknown): boolean {
  if (!(error instanceof UpstreamError)) return false;
  return error.status === undefined || error.status === 429 || error.status >= 500;
}

async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  init: RequestInit = {},
): Promise<{ data: T; headers: Headers }> {
  const retryDelays = (init.method ?? "GET") === "GET" ? RETRY_DELAYS_MS : [];
  for (let attempt = 0; ; attempt++) {
    try {
      return await requestOnce(path, schema, init);
    } catch (error) {
      const delay = retryDelays[attempt];
      if (delay === undefined || !isTransient(error)) throw error;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

async function requestOnce<T>(
  path: string,
  schema: z.ZodType<T>,
  init: RequestInit,
): Promise<{ data: T; headers: Headers }> {
  const url = new URL(path, baseUrl());
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: { Accept: "application/json", ...init.headers },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (cause) {
    const reason = cause instanceof Error && cause.name === "TimeoutError" ? "timed out" : "failed";
    throw new UpstreamError(`${init.method ?? "GET"} ${url.pathname} ${reason}`, { cause });
  }

  if (!response.ok) {
    throw new UpstreamError(
      `${init.method ?? "GET"} ${url.pathname} responded ${response.status}`,
      {
        status: response.status,
      },
    );
  }

  const parsed = schema.safeParse(await response.json());
  if (!parsed.success) {
    throw new UpstreamError(`${url.pathname} returned an unexpected payload`, {
      status: response.status,
      cause: parsed.error,
    });
  }
  return { data: parsed.data, headers: response.headers };
}

export type PostsPage = {
  posts: Post[];
  page: number;
  total: number;
  hasMore: boolean;
};

export async function fetchPostsPage(page: number, limit = POSTS_PER_PAGE): Promise<PostsPage> {
  const query = new URLSearchParams({ _page: String(page), _limit: String(limit) });
  const { data, headers } = await request(`/posts?${query}`, z.array(postSchema));
  // json-server reports the collection size in X-Total-Count; fall back to what we got.
  const totalHeader = Number(headers.get("x-total-count"));
  const total = Number.isFinite(totalHeader) && totalHeader > 0 ? totalHeader : data.length;
  return { posts: data, page, total, hasMore: page * limit < total };
}

/** Returns null when the post does not exist (upstream 404), so pages can render notFound(). */
export async function fetchPost(id: number): Promise<Post | null> {
  try {
    const { data } = await request(`/posts/${id}`, postSchema);
    return data;
  } catch (error) {
    if (error instanceof UpstreamError && error.status === 404) return null;
    throw error;
  }
}

export async function fetchComments(postId: number): Promise<Comment[]> {
  const { data } = await request(`/posts/${postId}/comments`, z.array(commentSchema));
  return data;
}

/**
 * jsonplaceholder accepts the POST and echoes the comment back, but does not store it
 * and always answers with id 501. Callers must not use that id as a React key.
 */
export async function createComment(postId: number, input: NewComment): Promise<Comment> {
  const { data } = await request(`/posts/${postId}/comments`, commentSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=UTF-8" },
    body: JSON.stringify({ ...input, postId }),
  });
  return data;
}
