/** Liveness probe for Docker HEALTHCHECK and the E2E web server. Does not call upstream. */
export function GET() {
  return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
