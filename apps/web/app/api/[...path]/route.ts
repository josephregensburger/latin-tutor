// Only preserve the existing public endpoints. Quiz operations use server actions.
const endpoints = new Set([
  "/api/health",
  "/api/dbhealth",
  "/api/dev/practice",
  "/api/dev/practice/review",
]);

async function forward(request: Request) {
  const { pathname, search } = new URL(request.url);
  if (!endpoints.has(pathname)) return new Response(null, { status: 404 });
  const headers = new Headers();
  for (const name of ["authorization", "content-type"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const origin = process.env.API_URL || "http://127.0.0.1:3001";
  try {
    const response = await fetch(origin + pathname + search, {
      method: request.method,
      headers,
      body: request.method === "POST" ? await request.arrayBuffer() : undefined,
      cache: "no-store",
      redirect: "error",
    });
    return new Response(response.body, {
      status: response.status,
      headers: {
        "content-type": response.headers.get("content-type") || "application/json",
        "cache-control": "private, no-store",
      },
    });
  } catch {
    return Response.json({ status: "unavailable" }, { status: 503 });
  }
}
export { forward as GET, forward as POST };
