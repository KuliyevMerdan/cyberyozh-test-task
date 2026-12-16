import { http, HttpResponse } from "msw";

import { fixtureComments, fixturePosts } from "./fixtures";

export const API_URL = "https://jsonplaceholder.typicode.com";

/** Mirrors the json-server behaviour of jsonplaceholder that the app relies on. */
export const handlers = [
  http.get(`${API_URL}/posts`, ({ request }) => {
    const url = new URL(request.url);
    const page = Number(url.searchParams.get("_page") ?? 1);
    const limit = Number(url.searchParams.get("_limit") ?? fixturePosts.length);
    const slice = fixturePosts.slice((page - 1) * limit, page * limit);
    return HttpResponse.json(slice, {
      headers: { "X-Total-Count": String(fixturePosts.length) },
    });
  }),

  http.get(`${API_URL}/posts/:id`, ({ params }) => {
    const post = fixturePosts.find((p) => String(p.id) === params.id);
    return post ? HttpResponse.json(post) : HttpResponse.json({}, { status: 404 });
  }),

  http.get(`${API_URL}/posts/:id/comments`, ({ params }) =>
    HttpResponse.json(fixtureComments.filter((c) => String(c.postId) === params.id)),
  ),

  // Echoes the payload, stringifies postId and always answers id 501 — like the real API.
  http.post(`${API_URL}/posts/:id/comments`, async ({ request, params }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({ ...body, postId: String(params.id), id: 501 }, { status: 201 });
  }),
];
