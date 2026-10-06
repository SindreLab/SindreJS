import { save } from "sindrejs/general";
import { randomUUID } from "node:crypto";
import { admin_json, require_admin } from "../../../lib/admin-auth";
import { load_or_seed } from "../../../lib/storage-errors";
import { storage_path } from "../../../lib/storage-path";
import { is_article_list, MAX_ARTICLES, MAX_ARTICLE_CONTENT, MAX_ARTICLE_EXCERPT, MAX_ARTICLE_SLUG, MAX_ARTICLE_TITLE, type Article } from "../../../lib/article";
import { with_storage_lock } from "../../../lib/storage-lock";

export const runtime = "nodejs";

const storePath = storage_path("sindrejs-official-site-articles.json");
const seed: Article[] = [{ id: "article-001", title: "用 SindreJS 构建可观测的后台", slug: "sindrejs-admin", excerpt: "从模块健康到运行记录，把库本身变成产品基础设施。", status: "published", updatedAt: new Date().toISOString(), content: "# 用 SindreJS 构建后台\n\n这个编辑器使用 `utilsui/markdown` 预览，保存时通过 `general` 写入本地数据。\n\n## 下一步\n\n接入真实数据库后，可以继续复用同一套 API。" }];
const MAX_REQUEST_BYTES = 1_000_000;

async function getArticles() {
  return load_or_seed(storePath, () => seed.map((item) => ({ ...item })), is_article_list);
}

export async function GET() {
  const unauthorized = await require_admin();
  if (unauthorized) return unauthorized;
  return admin_json({ items: await with_storage_lock(getArticles) });
}

export async function POST(request: Request) {
  const unauthorized = await require_admin();
  if (unauthorized) return unauthorized;
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_REQUEST_BYTES) return admin_json({ error: "文章请求不能超过 1 MB" }, { status: 413 });
  const body = (() => { try { return JSON.parse(raw) as Partial<Article>; } catch { return null; } })();
  if (!body) return admin_json({ error: "请求不是有效的 JSON" }, { status: 422 });
  const input = body ?? {};
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const rawSlug = typeof input.slug === "string" ? input.slug.trim() : "";
  const excerpt = typeof input.excerpt === "string" ? input.excerpt.trim() : "";
  const content = typeof input.content === "string" ? input.content.trim() : "";
  if (!title || !rawSlug || !content) return admin_json({ error: "标题、slug 和正文不能为空" }, { status: 422 });
  const slug = rawSlug.toLowerCase().replace(/\s+/g, "-");
  if (!/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(slug) || slug.length > MAX_ARTICLE_SLUG) return admin_json({ error: `slug 只能包含字母、数字和单个连字符，且最多 ${MAX_ARTICLE_SLUG} 字` }, { status: 422 });
  if (title.length > MAX_ARTICLE_TITLE || excerpt.length > MAX_ARTICLE_EXCERPT || content.length > MAX_ARTICLE_CONTENT) return admin_json({ error: "文章字段超过长度限制" }, { status: 422 });
  const id = typeof input.id === "string" ? input.id.trim() : "";
  const updatedAt = typeof input.updatedAt === "string" ? input.updatedAt : undefined;
  const item: Article = { id: id || `article-${randomUUID()}`, title, slug, excerpt, content, status: input.status === "published" ? "published" : "draft", updatedAt: new Date().toISOString() };
  const result = await with_storage_lock(async () => {
    const current = await getArticles();
    const previous = current.find((entry) => entry.id === item.id);
    if (id && !previous) return { missing: true as const };
    if (previous && previous.updatedAt !== updatedAt) return { stale: true as const };
    if (current.some((entry) => entry.slug === slug && entry.id !== item.id)) return { conflict: true as const };
    if (!previous && current.length >= MAX_ARTICLES) return { full: true as const };
    const next = [item, ...current.filter((entry) => entry.id !== item.id)];
    await save(next, storePath);
    return { conflict: false as const, item };
  });
  if ("missing" in result && result.missing) return admin_json({ error: "文章已被删除，请重新加载文章列表" }, { status: 404 });
  if ("stale" in result && result.stale) return admin_json({ error: "文章已被其他页面更新，请重新加载后再保存" }, { status: 409 });
  if ("conflict" in result && result.conflict) return admin_json({ error: "这个 slug 已被其他文章使用" }, { status: 409 });
  if ("full" in result && result.full) return admin_json({ error: `文章数量不能超过 ${MAX_ARTICLES} 篇` }, { status: 422 });
  return admin_json({ success: true, item: result.item });
}

export async function DELETE(request: Request) {
  const unauthorized = await require_admin();
  if (unauthorized) return unauthorized;
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > 16_000) return admin_json({ error: "删除请求不能超过 16 KB" }, { status: 413 });
  const body = (() => { try { return JSON.parse(raw) as { id?: string; updatedAt?: string }; } catch { return null; } })();
  if (!body?.id) return admin_json({ error: "文章 id 不能为空" }, { status: 422 });
  const result = await with_storage_lock(async () => {
    const current = await getArticles();
    const next = current.filter((item) => item.id !== body.id);
    const previous = current.find((item) => item.id === body.id);
    if (!previous) return { missing: true as const };
    if (previous.updatedAt !== body.updatedAt) return { stale: true as const };
    await save(next, storePath);
    return { deleted: true as const };
  });
  if ("missing" in result && result.missing) return admin_json({ error: "文章不存在" }, { status: 404 });
  if ("stale" in result && result.stale) return admin_json({ error: "文章已被其他页面更新，请重新加载后再删除" }, { status: 409 });
  return admin_json({ success: true, id: body.id });
}
