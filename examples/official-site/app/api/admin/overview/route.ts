import { get_logger } from "sindre/general";
import { admin_json, require_admin } from "../../../lib/admin-auth";

export const runtime = "nodejs";

const logger = get_logger("official-site-admin", { level: "info" });

type ModuleProbe = { name: string; entry: string; specifier: string; runtime: string; usage: string };
type ModuleInfo = Omit<ModuleProbe, "specifier"> & { status: "ready" | "optional"; detail?: string; install?: string };
const moduleProbes: ModuleProbe[] = [
  { name: "general", entry: "sindre/general", specifier: "sindre/general", runtime: "Web / Node / Bun", usage: "HTTP、JSON、日志、文件" },
  { name: "2d", entry: "sindre/2d", specifier: "sindre/2d", runtime: "Browser", usage: "Canvas 标注" },
  { name: "3d", entry: "sindre/3d", specifier: "sindre/3d", runtime: "Browser / Node", usage: "模型、路径、网格" },
  { name: "ui", entry: "sindre/ui/panel", specifier: "sindre/ui/panel", runtime: "React", usage: "后台交互组件" },
  { name: "ai", entry: "sindre/ai", specifier: "sindre/ai", runtime: "Browser / Node", usage: "按需加载路由" },
  { name: "ai-onnx-web", entry: "sindre/ai/onnx/web", specifier: "sindre/ai/onnx/web", runtime: "Browser", usage: "ONNX Web" },
  { name: "ai-mediapipe", entry: "sindre/ai/mediapipe", specifier: "sindre/ai/mediapipe", runtime: "Browser", usage: "MediaPipe Vision" },
  { name: "ai-tfjs", entry: "sindre/ai/tfjs", specifier: "sindre/ai/tfjs", runtime: "Browser", usage: "TensorFlow.js" },
  { name: "agent", entry: "sindre/agent/sse", specifier: "sindre/agent/sse", runtime: "Node / Edge", usage: "SSE 传输" },
  { name: "agent-runtime", entry: "sindre/agent", specifier: "sindre/agent", runtime: "Node", usage: "LangChain Agent" },
];
const adminApiRoutes = ["login", "logout", "overview", "runs", "articles", "scenes", "settings"] as const;

const runtimeImport = new Function("specifier", "return import(specifier)") as (specifier: string) => Promise<unknown>;
const installCommands: Record<string, string> = {
  "sindre/ai/mediapipe": "bun add @mediapipe/tasks-vision",
  "sindre/ai/tfjs": "bun add @tensorflow/tfjs",
  "sindre/agent": "bun add langchain @langchain/core @langchain/openai zod",
};

async function probeModule({ specifier, ...module }: ModuleProbe): Promise<ModuleInfo> {
  try {
    await runtimeImport(specifier);
    return { ...module, status: "ready" };
  } catch (error) {
    const detail = error instanceof Error ? error.message.replace(/\s+/g, " ").slice(0, 140) : "模块依赖未安装";
    return { ...module, status: "optional", detail, install: installCommands[module.entry] };
  }
}

export async function GET() {
  const unauthorized = await require_admin();
  if (unauthorized) return unauthorized;
  const modules = await Promise.all(moduleProbes.map(probeModule));
  const ready = modules.filter((module) => module.status === "ready").length;
  logger.info({ modules: modules.length, ready }, "admin overview requested");
  return admin_json({
    metrics: { modules: modules.length, routes: adminApiRoutes.length, queued: 0, successRate: modules.length ? Math.round((ready / modules.length) * 100) : 0 },
    modules,
    generatedAt: new Date().toISOString(),
  });
}
