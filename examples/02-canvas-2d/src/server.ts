const root = new URL("..", import.meta.url);
const files: Record<string, string> = {
  "/": "index.html",
  "/index.html": "index.html",
  "/bundle.js": "dist/main.js",
};

Bun.serve({
  port: 4173,
  async fetch(request) {
    const relative = files[new URL(request.url).pathname];
    if (!relative) return new Response("Not found", { status: 404 });
    return new Response(Bun.file(new URL(relative, root)), {
      headers: { "Content-Type": relative.endsWith(".js") ? "text/javascript" : "text/html" },
    });
  },
});

console.log("Canvas example: http://localhost:4173");
