import { test } from "node:test";
import assert from "node:assert/strict";
const {
  success, error, retry, sleep, load, save, safeParseJSON, lazy_module, get_logger, get_file_logger,
  SSEDecoder, readSSEStream, createHttpClient, HttpError,
} = await import(process.env.SINDREJS_TEST_BUILD ? "../dist/general/index.js" : "../src/general/index.ts");
const { get_canvas_point, get_image_point, get_annotation_hit, show_annotation } = await import(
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
    adapter: async (config) => {
      calls.push(config);
      return { data: { ok: true }, status: 200, statusText: "OK", headers: {}, config };
    },
  });
  assert.deepEqual(await client.post("items", { x: 1 }), { ok: true });
  assert.equal(calls[0].baseURL, "https://example.org/api/");
  assert.equal(calls[0].url, "items");
  assert.equal(calls[0].headers.get("x-base"), "yes");
  assert.equal(calls[0].headers.get("content-type"), "application/json");
  assert.equal(calls.length, 1);
  const { AxiosError } = await import("axios");
  const bad = createHttpClient({ baseURL: "https://example.org/", adapter: async (config) => {
    const response = { data: "oops", status: 500, statusText: "Bad", headers: {}, config };
    throw new AxiosError("bad", "ERR_BAD_RESPONSE", config, undefined, response);
  } });
  await assert.rejects(bad.get("broken"), HttpError);
});

test("Canvas transform round-trip and rotated box hit detection", () => {
  const view = { scale: 2, offsetX: 12, offsetY: -7 };
  assert.deepEqual(get_image_point(get_canvas_point({ x: 5, y: 4 }, view), view), { x: 5, y: 4 });
  const obb = { kind: "rotatedRect", cx: 10, cy: 10, width: 8, height: 4, angle: Math.PI / 2 };
  assert.equal(get_annotation_hit(obb, { x: 10, y: 13 }, 0), true);
  assert.equal(get_annotation_hit(obb, { x: 13, y: 10 }, 0), false);
  assert.equal(get_annotation_hit({ kind: "polygon", points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 10 }] }, { x: 2, y: 2 }, 0), true);
});

test("Canvas drawing restores caller state", () => {
  const calls = [];
  const ctx = new Proxy({}, { get: (target, key) => target[key] ?? ((...args) => calls.push([key, ...args])) });
  show_annotation(ctx, { kind: "keypoint", x: 2, y: 3 }, { scale: 2, offsetX: 0, offsetY: 0 });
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

test("ONNX runner shares release behavior across runtimes", async () => {
  const { createRunner } = await import(process.env.SINDREJS_TEST_BUILD
    ? "../dist/ai/onnx/runner.js" : "../src/ai/onnx/runner.ts");
  let releases = 0;
  const runner = createRunner({ inputNames: ["input"], outputNames: ["output"],
    async run(feeds) { return feeds; }, async release() { releases++; } });
  assert.deepEqual(await runner.run({ input: 1 }), { input: 1 });
  assert.deepEqual(runner.inputNames, ["input"]);
  await runner.release();
  await runner.release();
  assert.equal(releases, 1);
  assert.throws(() => runner.run({ input: 2 }), /released/);
});

test("Pino logger names components and redacts secrets in files", async () => {
  const { mkdtemp, readFile, readdir, rm } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const { tmpdir } = await import("node:os");
  const dir = await mkdtemp(join(tmpdir(), "sindrejs-logs-"));
  try {
    const parent = get_logger("host", { enabled: false });
    const component = get_logger("renderer", { parent });
    assert.equal(typeof component.warning, "function");
    const file = await get_file_logger("studio", { log_dir: dir, console_output: false });
    file.logger.success({ password: "secret" }, "ready");
    file.logger.error({ token: "secret" }, "failed");
    await file.close();
    const files = await readdir(dir);
    const logs = (await readFile(join(dir, files.find((name) => /^run\..*\.log$/.test(name))), "utf8")).trim().split("\n").map(JSON.parse);
    assert.equal(logs.length, 2);
    assert.equal(logs[0].password, "[Redacted]");
    assert.equal(logs[0].level, 35);
    assert.equal(logs[1].token, "[Redacted]");
    assert.equal((await readFile(join(dir, files.find((name) => /^error\..*\.log$/.test(name))), "utf8")).trim().split("\n").length, 1);
  } finally { await rm(dir, { recursive: true, force: true }); }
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
