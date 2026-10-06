export type ScenePoint = [number, number, number];
export type Scene = { id: string; name: string; points: ScenePoint[]; updatedAt: string };

export const MAX_SCENE_COORDINATE = 1_000_000;
export const MAX_SCENE_POINTS = 32;

export function is_scene_point(value: unknown): value is ScenePoint {
  return Array.isArray(value) && value.length === 3
    && value.every((item) => typeof item === "number" && Number.isFinite(item) && Math.abs(item) <= MAX_SCENE_COORDINATE);
}

export function is_scene(value: unknown): value is Scene {
  if (!value || typeof value !== "object") return false;
  const scene = value as Partial<Scene>;
  return typeof scene.id === "string" && scene.id.length > 0 && scene.id.length <= 100
    && typeof scene.name === "string" && scene.name.length > 0 && scene.name.length <= 100
    && typeof scene.updatedAt === "string" && Number.isFinite(Date.parse(scene.updatedAt))
    && Array.isArray(scene.points) && scene.points.length >= 2 && scene.points.length <= MAX_SCENE_POINTS
    && scene.points.every(is_scene_point);
}

export function is_scene_document(value: unknown): value is { name: string; points: ScenePoint[] } {
  if (!value || typeof value !== "object") return false;
  const scene = value as { name?: unknown; points?: unknown };
  return typeof scene.name === "string" && scene.name.length > 0 && scene.name.length <= 100
    && Array.isArray(scene.points) && scene.points.length >= 2 && scene.points.length <= MAX_SCENE_POINTS
    && scene.points.every(is_scene_point);
}
