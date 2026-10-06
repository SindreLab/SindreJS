import { create_versioned_store, save } from "sindrejs/general";
import { admin_json, require_admin } from "../../../lib/admin-auth";
import { load_or_seed } from "../../../lib/storage-errors";
import { storage_path } from "../../../lib/storage-path";
import { is_scene, is_scene_point, MAX_SCENE_COORDINATE, MAX_SCENE_POINTS, type Scene, type ScenePoint } from "../../../lib/scene";
import { with_storage_lock } from "../../../lib/storage-lock";

export const runtime = "nodejs";
const storePath = storage_path("sindrejs-official-site-scenes.json");
const seed: Scene = { id: "scene-main", name: "主路径演示", points: [[-1.8, 0, -1], [-.7, .8, 0], [.4, -.2, 1], [1.8, .7, .2]], updatedAt: new Date().toISOString() };
const MAX_REQUEST_BYTES = 64_000;

async function getScene() { return load_or_seed(storePath, () => ({ ...seed, points: seed.points.map((point) => [...point] as ScenePoint) }), is_scene); }
const sceneStore = create_versioned_store<Scene, string>({
  read: async () => { const value = await getScene(); return { value, version: value.updatedAt }; },
  write: async (value) => { await save(value, storePath); return { value, version: value.updatedAt }; },
});

export async function GET() {
  const unauthorized = await require_admin(); if (unauthorized) return unauthorized;
  return admin_json({ scene: (await with_storage_lock(() => sceneStore.read())).value });
}

export async function POST(request: Request) {
  const unauthorized = await require_admin(); if (unauthorized) return unauthorized;
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_REQUEST_BYTES) return admin_json({ error: "场景请求不能超过 64 KB" }, { status: 413 });
  const body = (() => { try { return JSON.parse(raw) as Partial<Scene>; } catch { return null; } })();
  if (!body) return admin_json({ error: "请求不是有效的 JSON" }, { status: 422 });
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const points = Array.isArray(body?.points) ? body.points : [];
  if (!name || name.length > 100 || points.length < 2 || points.length > MAX_SCENE_POINTS || !points.every(is_scene_point)) return admin_json({ error: `场景名称（最多 100 字）和范围在 ±${MAX_SCENE_COORDINATE} 内的 2 到 ${MAX_SCENE_POINTS} 个三维控制点是必需的` }, { status: 422 });
  const updatedAt = typeof body?.updatedAt === "string" ? body.updatedAt : undefined;
  const saved = await with_storage_lock(async () => {
    const expectedVersion = updatedAt ?? (await sceneStore.read()).version;
    return sceneStore.update(expectedVersion, (current) => ({
      id: current.id,
      name,
      points: points as ScenePoint[],
      updatedAt: new Date().toISOString(),
    }));
  });
  if (!saved.ok) return admin_json({ error: "3D 场景已被其他页面更新，请重新加载最新版本" }, { status: 409 });
  return admin_json({ success: true, scene: saved.value });
}
