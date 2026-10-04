import { test } from "node:test";
import assert from "node:assert/strict";
const {
  success, error, retry, sleep, load, save, safeParseJSON, lazy_module,
  SSEDecoder, readSSEStream, createHttpClient, HttpError,
} = await import(process.env.SINDREJS_TEST_BUILD ? "../dist/general/index.js" : "../src/general/index.ts");
const { imageToCanvas, canvasToImage, hitTest, drawAnnotation } = await import(
  process.env.SINDREJS_TEST_BUILD ? "../dist/utils_2d/index.js" : "../src/utils_2d/index.ts"
);

test("Result names and automatic JSON loading", async () => {
  assert.deepEqual(success(4), { success: true, value: 4 });
  assert.deepEqual(error("bad"), { success: false, error: "bad" });
  assert.equal(safeParseJSON("not-json").success, false);
  assert.deepEqual(await load(new File(['{"a":1}'], "a.json")), { a: 1 });
});

test("retry stops at success or cancellation", async () => {
  let calls = 0;
  assert.equal(await retry(() => { if (++calls < 3) throw Error("temporary"); return "ok"; },
    { delayMs: 0 }), "ok");
  assert.equal(calls, 3);
  const controller = new AbortController();
  const wait = sleep(2000, controller.signal);
  controller.abort(new Error("cancelled"));
  await assert.rejects(wait, /cancelled/);
  await assert.rejects(retry(() => 1, { attempts: 0 }), RangeError);
});

test("SSE handles split UTF-8, CRLF, multiline payloads, and trailing frame", () => {
  const parser = new SSEDecoder();
  const bytes = new TextEncoder().encode("id: x\r\nevent: news\r\ndata: 你\r\ndata: 好\r\n\r\ndata: tail");
  const all = [];
  for (const byte of bytes) all.push(...parser.push(Uint8Array.of(byte)));
  all.push(...parser.push(new Uint8Array(), true));
  assert.deepEqual(all, [
    { data: "你\n好", event: "news", id: "x" },
    { data: "tail", id: "x" },
  ]);
});

test("readSSEStream cancels reader when consumer stops", async () => {
  let cancelled = false;
  const response = new Response(new ReadableStream({
    start(c) { c.enqueue(new TextEncoder().encode("data: one\n\n")); },
    cancel() { cancelled = true; },
  }));
  for await (const event of readSSEStream(response)) {
    assert.equal(event.data, "one");
    break;
  }
  assert.equal(cancelled, true);
});

test("HTTP client merges headers and does not retry failed writes", async () => {
  const calls = [];
  const client = createHttpClient({
    baseURL: "https://example.org/api/",
    headers: { "X-Base": "yes" },
    fetch: async (url, init) => {
      calls.push({ url, init });
      return new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } });
    },
  });
  assert.deepEqual(await client.post("items", { x: 1 }), { ok: true });
  assert.equal(calls[0].url, "https://example.org/api/items");
  assert.equal(calls[0].init.headers.get("x-base"), "yes");
  assert.equal(calls[0].init.headers.get("content-type"), "application/json");
  const bad = createHttpClient({ baseURL: "https://example.org/", fetch: async () => new Response("oops", { status: 500 }) });
  await assert.rejects(bad.get("broken"), HttpError);
});

test("Canvas transform round-trip and rotated box hit detection", () => {
  const view = { scale: 2, offsetX: 12, offsetY: -7 };
  assert.deepEqual(canvasToImage(imageToCanvas({ x: 5, y: 4 }, view), view), { x: 5, y: 4 });
  const obb = { kind: "rotatedRect", cx: 10, cy: 10, width: 8, height: 4, angle: Math.PI / 2 };
  assert.equal(hitTest(obb, { x: 10, y: 13 }, 0), true);
  assert.equal(hitTest(obb, { x: 13, y: 10 }, 0), false);
  assert.equal(hitTest({ kind: "polygon", points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 10 }] }, { x: 2, y: 2 }, 0), true);
});

test("Canvas drawing restores caller state", () => {
  const calls = [];
  const ctx = new Proxy({}, { get: (target, key) => target[key] ?? ((...args) => calls.push([key, ...args])) });
  drawAnnotation(ctx, { kind: "keypoint", x: 2, y: 3 }, { scale: 2, offsetX: 0, offsetY: 0 });
  assert.equal(calls[0][0], "save");
  assert.equal(calls.at(-1)[0], "restore");
});

test("lazy module shares an import and retries after failure", async () => {
  let calls = 0;
  const get = lazy_module(async () => { calls++; if (calls === 1) throw Error("retry"); return { answer: 42 }; });
  await assert.rejects(get(), /retry/);
  assert.deepEqual(await Promise.all([get(), get()]), [{ answer: 42 }, { answer: 42 }]);
  assert.equal(calls, 2);
});

test("unified module loader and 3D formats", async () => {
  const { load_module } = await import(process.env.SINDREJS_TEST_BUILD ? "../dist/index.js" : "../src/index.ts");
  const threeD = await load_module("utils_3d");
  assert.equal(typeof threeD.get_ply, "function");
  assert.equal((await load_module("ai")).get_node_onnx_runner instanceof Function, true);
  const { mkdtemp, rm } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const { tmpdir } = await import("node:os");
  const { BoxGeometry, Mesh } = await import("three");
  const dir = await mkdtemp(join(tmpdir(), "sindrejs-mesh-"));
  try {
    const mesh = new Mesh(new BoxGeometry(1, 2, 3));
    for (const ext of ["ply", "stl", "obj", "glb", "gltf"]) {
      const file = join(dir, `shape.${ext}`);
      await save(file, mesh);
      const parsed = await load(file);
      assert.ok(ext === "ply" || ext === "stl" ? parsed.isBufferGeometry : ext === "obj" ? parsed.isObject3D : parsed.scene?.isObject3D, ext);
      assert.ok((await load(file, { as: "bytes" })).byteLength > 0, ext);
    }
    const onnx = join(dir, "sample.onnx");
    await save(onnx, Uint8Array.of(1, 2, 3));
    assert.deepEqual(await load(onnx, { as: "bytes" }), Uint8Array.of(1, 2, 3));
  } finally { await rm(dir, { recursive: true, force: true }); }
});
