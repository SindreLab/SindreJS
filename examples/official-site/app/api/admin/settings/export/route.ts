import { save } from "sindrejs/general";
import { admin_json, require_admin } from "../../../../lib/admin-auth";
import { load_optional } from "../../../../lib/storage-errors";
import { storage_path } from "../../../../lib/storage-path";
import { is_article_list, type Article } from "../../../../lib/article";
import { is_scene, type Scene } from "../../../../lib/scene";
import { with_storage_lock } from "../../../../lib/storage-lock";

export const runtime = "nodejs";

const files = {
  articles: storage_path("sindrejs-official-site-articles.json"),
  runs: storage_path("sindrejs-official-site-admin-runs.json"),
  scenes: storage_path("sindrejs-official-site-scenes.json"),
};
type Run = { id: string; action: string; status: "success" | "failed"; duration: number; createdAt: string; detail: string };
type Backup = { exportedAt?: string; articles?: unknown; runs?: unknown; scenes?: unknown };

function is_run(value: unknown): value is Run {
  if (!value || typeof value !== "object") return false;
  const run = value as Partial<Run>;
  return typeof run.id === "string" && run.id.length > 0 && run.id.length <= 200
    && typeof run.action === "string" && run.action.length <= 200
    && (run.status === "success" || run.status === "failed")
    && typeof run.duration === "number" && Number.isFinite(run.duration) && run.duration >= 0
    && typeof run.createdAt === "string" && Number.isFinite(Date.parse(run.createdAt))
    && typeof run.detail === "string" && run.detail.length <= 200_000;
}

function has_valid_backup(value: unknown): value is Backup {
  if (!value || typeof value !== "object") return false;
  const backup = value as Backup;
  return (backup.articles === undefined || backup.articles === null || is_article_list(backup.articles))
    && (backup.runs === undefined || backup.runs === null || Array.isArray(backup.runs) && backup.runs.length <= 1_000 && backup.runs.every(is_run))
    && (backup.scenes === undefined || backup.scenes === null || is_scene(backup.scenes));
}

export async function GET() {
  const unauthorized = await require_admin(); if (unauthorized) return unauthorized;
  return admin_json(await with_storage_lock(async () => ({
    exportedAt: new Date().toISOString(),
    articles: await load_optional(files.articles, is_article_list),
    runs: await load_optional(files.runs, (value): value is Run[] => Array.isArray(value) && value.every(is_run)),
    scenes: await load_optional(files.scenes, is_scene),
  })));
}

export async function POST(request: Request) {
  const unauthorized = await require_admin(); if (unauthorized) return unauthorized;
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > 10_000_000) return admin_json({ error: "备份文件不能超过 10 MB" }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(raw); }
  catch { return admin_json({ error: "备份不是有效的 JSON，未写入任何数据" }, { status: 422 }); }
  if (!has_valid_backup(body)) return admin_json({ error: "备份格式无效，未写入任何数据" }, { status: 422 });
  const backup = body as Backup;
  await with_storage_lock(async () => {
    if (backup.articles !== undefined && backup.articles !== null) await save(backup.articles as Article[], files.articles);
    if (backup.runs !== undefined && backup.runs !== null) await save(backup.runs, files.runs);
    if (backup.scenes !== undefined && backup.scenes !== null) await save(backup.scenes, files.scenes);
  });
  return admin_json({ success: true });
}
