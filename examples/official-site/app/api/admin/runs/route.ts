import { create_versioned_store, save, get_logger, read_json_request, safe_parse_json } from "sindrejs/general";
import { randomUUID } from "node:crypto";
import { admin_json, require_admin } from "../../../lib/admin-auth";
import { load_or_seed } from "../../../lib/storage-errors";
import { storage_path } from "../../../lib/storage-path";
import { with_storage_lock } from "../../../lib/storage-lock";

export const runtime = "nodejs";

type Run = { id: string; action: string; status: "success" | "failed"; duration: number; createdAt: string; detail: string };
const logger = get_logger("official-site-admin-runs", { level: "info" });
const seedRuns: Run[] = [
  { id: "run-001", action: "JSON inspect", status: "success", duration: 42, createdAt: new Date(Date.now() - 240_000).toISOString(), detail: "general / safe_parse_json" },
  { id: "run-002", action: "Module health", status: "success", duration: 86, createdAt: new Date(Date.now() - 540_000).toISOString(), detail: "6 modules checked" },
  { id: "run-003", action: "JSON inspect", status: "success", duration: 31, createdAt: new Date(Date.now() - 900_000).toISOString(), detail: "general / get_http_client" },
];
const storePath = storage_path("sindrejs-official-site-admin-runs.json");
const MAX_SOURCE_LENGTH = 200_000;
const MAX_REQUEST_BYTES = 1_000_000;
const MAX_RUNS = 1_000;
function positive_integer(value: string | null, fallback: number, maximum = Number.MAX_SAFE_INTEGER) {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 1 ? Math.min(parsed, maximum) : fallback;
}
let version = 0;
function isRun(value: unknown): value is Run {
  if (!value || typeof value !== "object") return false;
  const run = value as Partial<Run>;
  return typeof run.id === "string" && run.id.length > 0 && typeof run.action === "string" && (run.status === "success" || run.status === "failed")
    && typeof run.duration === "number" && Number.isFinite(run.duration) && run.duration >= 0
    && typeof run.createdAt === "string" && Number.isFinite(Date.parse(run.createdAt)) && typeof run.detail === "string";
}

async function getRuns(): Promise<Run[]> { return load_or_seed(storePath, () => seedRuns.map((run) => ({ ...run })), (value): value is Run[] => Array.isArray(value) && value.every(isRun)); }

const runsStore = create_versioned_store<Run[], number>({
  read: async () => ({ value: await getRuns(), version }),
  write: async (value) => { const next = value.map((run) => ({ ...run })); await save(next, storePath); version++; return { value: next, version }; },
});

export async function GET(request: Request) {
  const unauthorized = await require_admin();
  if (unauthorized) return unauthorized;
  const { value: runs } = await with_storage_lock(() => runsStore.read());
  const url = new URL(request.url);
  const page = positive_integer(url.searchParams.get("page"), 1);
  const pageSize = positive_integer(url.searchParams.get("pageSize"), 8, 20);
  const start = (page - 1) * pageSize;
  return admin_json({ items: runs.slice(start, start + pageSize), total: runs.length, hasMore: start + pageSize < runs.length });
}

export async function POST(request: Request) {
  const unauthorized = await require_admin();
  if (unauthorized) return unauthorized;
  const parsedRequest = await read_json_request<{ source?: unknown }>(request, { maxBytes: MAX_REQUEST_BYTES });
  if (!parsedRequest.ok) return admin_json({ success: false, error: parsedRequest.error }, { status: parsedRequest.status });
  const body = parsedRequest.value;
  if (!body || typeof body.source !== "string") return admin_json({ success: false, error: "source 必须是字符串。" }, { status: 400 });
  const source = body.source;
  if (source.length > MAX_SOURCE_LENGTH) return admin_json({ success: false, error: "source 不能超过 200000 个字符。" }, { status: 413 });
  const result = safe_parse_json(source);
  let saved: Awaited<ReturnType<typeof runsStore.update>>;
  do {
    saved = await with_storage_lock(async () => {
      const current = await runsStore.read();
      return runsStore.update(current.version, (runs) => {
      const run: Run = {
      id: `run-${randomUUID()}`,
      action: "JSON inspect",
      status: result.success ? "success" : "failed",
      duration: Math.max(12, Math.round(source.length * 0.8)),
      createdAt: new Date().toISOString(),
      detail: result.success ? "general / safe_parse_json" : result.error.message,
      };
      return [run, ...runs].slice(0, MAX_RUNS);
      });
    });
  } while (!saved.ok);
  const run = saved.value[0]!;
  logger.info({ id: run.id, status: run.status }, "admin run created");
  return admin_json({ success: result.success, run, data: result.success ? result.value : undefined, error: result.success ? undefined : result.error.message }, { status: result.success ? 200 : 422 });
}
