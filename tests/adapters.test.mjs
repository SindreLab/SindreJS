import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadJSON, saveJSON } from "../src/general/index.ts";
import { nodeFileStore } from "../src/general/node.ts";
import { BoxGeometry, Mesh, MeshBasicMaterial, PerspectiveCamera, Group } from "three";
import { fitCameraToObject, disposeObject } from "../src/utils_3d/index.ts";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AsyncStatus, NotifyHost, NotifyProvider } from "../src/utils_ui/react.tsx";

test("Node file adapter preserves JSON", async () => {
  const dir = await mkdtemp(join(tmpdir(), "sindrejs-"));
  try {
    const path = join(dir, "one.json");
    await saveJSON(path, { value: "中文" }, nodeFileStore());
    assert.deepEqual(await loadJSON(path, nodeFileStore()), { value: "中文" });
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("Bun file adapter preserves JSON", async () => {
  if (!globalThis.Bun) return;
  const { bunFileStore } = await import("../src/general/bun.ts");
  const dir = await mkdtemp(join(tmpdir(), "sindrejs-bun-"));
  try {
    const path = join(dir, "one.json");
    await saveJSON(path, { value: 42 }, bunFileStore());
    assert.deepEqual(await loadJSON(path, bunFileStore()), { value: 42 });
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("Three.js camera fitting and owned resource disposal", () => {
  const mesh = new Mesh(new BoxGeometry(2, 4, 6), new MeshBasicMaterial());
  const group = new Group(); group.add(mesh);
  const camera = new PerspectiveCamera(60, 1.5, .1, 1000);
  camera.position.set(0, 0, 15);
  const { center, distance } = fitCameraToObject(camera, group);
  assert.deepEqual(center.toArray(), [0, 0, 0]);
  assert.ok(distance > 3);
  let geometryDisposed = false, materialDisposed = false;
  mesh.geometry.addEventListener("dispose", () => { geometryDisposed = true; });
  mesh.material.addEventListener("dispose", () => { materialDisposed = true; });
  disposeObject(group);
  assert.equal(geometryDisposed && materialDisposed, true);
});

test("UI components render on server without browser globals", () => {
  const status = renderToStaticMarkup(createElement(AsyncStatus, { busy: true, children: "done" }));
  assert.match(status, /aria-busy="true"/);
  const markup = renderToStaticMarkup(createElement(NotifyProvider, null,
    createElement(NotifyHost)));
  assert.match(markup, /Notifications/);
});
