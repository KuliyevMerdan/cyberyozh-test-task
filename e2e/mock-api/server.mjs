/*
 * Local replica of jsonplaceholder.typicode.com: serves a snapshot of its real data (data.json)
 * with the json-server behaviour the app relies on. E2E tests run against it, so they do not
 * depend on a third-party service being up; it also allows working offline.
 *
 *   npm run mock:api                                   # http://127.0.0.1:4010
 *   JSONPLACEHOLDER_URL=http://127.0.0.1:4010 npm run dev
 *
 * Env: MOCK_API_PORT (default 4010), MOCK_API_LATENCY_MS (default 0) to emulate a slow API,
 * MOCK_API_LOG=1 to print every request.
 * No dependencies on purpose: plain node:http.
 */
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const { posts, comments } = JSON.parse(
  readFileSync(new URL("./data.json", import.meta.url), "utf8"),
);
const port = Number(process.env.MOCK_API_PORT ?? 4010);
const latency = Number(process.env.MOCK_API_LATENCY_MS ?? 0);
const log = process.env.MOCK_API_LOG === "1";

function send(res, status, body, headers = {}) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...headers });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  let raw = "";
  for await (const chunk of req) raw += chunk;
  try {
    return JSON.parse(raw || "{}");
  } catch {
    return null;
  }
}

async function handle(req, res) {
  const url = new URL(req.url ?? "/", "http://localhost");
  const [collection, id, nested, ...rest] = url.pathname.split("/").filter(Boolean);
  if (collection !== "posts" || rest.length > 0) return send(res, 404, {});

  // GET /posts?_page=&_limit= — paginated, total in X-Total-Count (json-server).
  if (!id) {
    if (req.method !== "GET") return send(res, 405, {});
    const page = Number(url.searchParams.get("_page"));
    const limit = Number(url.searchParams.get("_limit"));
    const slice = page > 0 && limit > 0 ? posts.slice((page - 1) * limit, page * limit) : posts;
    return send(res, 200, slice, { "X-Total-Count": String(posts.length) });
  }

  // GET /posts/:id — 404 with {} for an unknown post.
  if (!nested) {
    const post = posts.find((p) => String(p.id) === id);
    return post ? send(res, 200, post) : send(res, 404, {});
  }

  if (nested !== "comments") return send(res, 404, {});

  // GET /posts/:id/comments — [] for an unknown post, like the real API.
  if (req.method === "GET") {
    return send(
      res,
      200,
      comments.filter((c) => String(c.postId) === id),
    );
  }

  // POST /posts/:id/comments — echoed back, not stored; postId comes from the URL as a string
  // and the id is always 501 (the next id after the 500 comments), exactly like the real API.
  if (req.method === "POST") {
    const body = await readJson(req);
    if (body === null || typeof body !== "object") return send(res, 400, {});
    return send(res, 201, { ...body, postId: id, id: comments.length + 1 });
  }

  return send(res, 405, {});
}

createServer((req, res) => {
  if (log) console.log(req.method, req.url);
  setTimeout(() => {
    handle(req, res).catch(() => send(res, 500, {}));
  }, latency);
}).listen(port, "127.0.0.1", () => {
  console.log(`jsonplaceholder replica: http://127.0.0.1:${port} (${posts.length} posts)`);
});
