"use client";

import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { ArrowLeft, Download, Eye, ExternalLink, FileText, RefreshCw, Save, Search, Trash2, Upload } from "lucide-react";
import { MarkdownView } from "sindrejs/utilsui/markdown/lite";
import { use_unsaved_changes_guard } from "sindrejs/utilsui/react";
import { create_safe_storage, debounce, download_blob, HttpError, load, save_file_with_picker, to_slug } from "sindrejs/general";
import { admin_api as api, admin_error_message } from "../../lib/admin-client";
import { is_article_draft, MAX_ARTICLE_CONTENT, MAX_ARTICLE_EXCERPT, MAX_ARTICLE_SLUG, MAX_ARTICLE_TITLE, type Article } from "../../lib/article";
import { AdminTopbar } from "../../components/admin-topbar";

const blank: Article = { id: "", title: "", slug: "", excerpt: "", content: "# 新文章\n\n开始写作…", status: "draft", updatedAt: "" };
const draftKey = (id: string) => `sindrejs:article-draft:${id || "new"}`;
const browserStorage = create_safe_storage();
const readDraft = (key: string) => browserStorage.get(key);
const removeDraft = (key: string) => { browserStorage.remove(key); };

export default function ArticlesPage() {
  const [items, setItems] = useState<Article[]>([]); const [article, setArticle] = useState<Article>(blank); const [savedArticle, setSavedArticle] = useState<Article>(blank); const [query, setQuery] = useState(""); const [statusFilter, setStatusFilter] = useState<"all" | Article["status"]>("all"); const [preview, setPreview] = useState(false); const [notice, setNotice] = useState("正在加载文章…"); const [localDraft, setLocalDraft] = useState(false); const [saving, setSaving] = useState(false); const [deleting, setDeleting] = useState(false); const [refreshing, setRefreshing] = useState(false); const [conflict, setConflict] = useState(false);
  const saveLocalDraft = useMemo(() => debounce((key: string, value: string) => {
    if (!browserStorage.set(key, value)) setNotice("本地草稿无法保存，请检查浏览器存储权限或空间");
  }, 700), []);
  const dirty = JSON.stringify(article) !== JSON.stringify(savedArticle);
  const visibleItems = items.filter((item) => (statusFilter === "all" || item.status === statusFilter) && `${item.title} ${item.slug}`.toLowerCase().includes(query.trim().toLowerCase()));
  useEffect(() => { void refreshArticleList(true); }, []);
  useEffect(() => { if (dirty) { setLocalDraft(true); saveLocalDraft(draftKey(article.id), JSON.stringify(article)); } }, [article, dirty, saveLocalDraft]);
  useEffect(() => () => saveLocalDraft.cancel(), [saveLocalDraft]);
  use_unsaved_changes_guard(dirty);
  function update<K extends keyof Article>(key: K, value: Article[K]) { setArticle((current) => ({ ...current, [key]: value })); }
  function updateTitle(value: string) { setArticle((current) => ({ ...current, title: value, slug: current.slug ? current.slug : to_slug(value, "") })); }
  async function refreshArticleList(initial = false) {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const data = await api.get<{ items: Article[] }>("/api/admin/articles");
      setItems(data.items);
      if (initial || !dirty) {
        const newDraft = initial && !article.id ? recoverDraft(blank) : blank;
        const hasNewDraft = newDraft !== blank;
        const serverArticle = hasNewDraft ? blank : data.items.find((item) => item.id === article.id) ?? data.items[0] ?? blank;
        const recovered = hasNewDraft ? newDraft : recoverDraft(serverArticle);
        setArticle(recovered); setSavedArticle(serverArticle); setLocalDraft(recovered !== serverArticle);
      }
      setConflict(false); setNotice(`${data.items.length} 篇文章，已更新列表`);
    } catch (error) {
      setNotice(admin_error_message(error, "读取文章"));
    } finally { setRefreshing(false); }
  }
  function recoverDraft(next: Article) {
    const stored = readDraft(draftKey(next.id));
    if (!stored) return next;
    try {
      const candidate = JSON.parse(stored) as Article;
      if (!is_article_draft(candidate) || candidate.id !== next.id || JSON.stringify(candidate) === JSON.stringify(next)) { removeDraft(draftKey(next.id)); return next; }
      const stale = Boolean(next.id && candidate.updatedAt !== next.updatedAt);
      const message = stale
        ? `《${next.title || "新文章"}》的本地草稿基于旧版本，服务器内容可能已经更新。仍要恢复本地草稿吗？`
        : `发现《${next.title || "新文章"}》的本地未提交草稿，是否恢复？`;
      if (window.confirm(message)) return candidate;
      removeDraft(draftKey(next.id));
      return next;
    } catch { removeDraft(draftKey(next.id)); return next; }
  }
  function selectArticle(next: Article) { if (dirty && !window.confirm("当前文章有未保存修改，确定切换吗？")) return; const recovered = recoverDraft(next); setArticle(recovered); setSavedArticle(next); setLocalDraft(recovered !== next); setConflict(false); }
  function clearLocalDraft() { saveLocalDraft.cancel(); removeDraft(draftKey(article.id)); setLocalDraft(false); setNotice("本地草稿已清除"); }
  async function importMarkdown(file: File) { if (dirty && !window.confirm("当前文章有未保存修改，确定导入并覆盖正文吗？")) return; try { const content = await load<string>(file, { maxBytes: MAX_ARTICLE_CONTENT * 4 }); if (typeof content !== "string") throw new Error("文件不是文本"); if (content.length > MAX_ARTICLE_CONTENT) throw new Error(`正文不能超过 ${MAX_ARTICLE_CONTENT.toLocaleString()} 个字符`); const title = article.title || file.name.replace(/\.[^.]+$/, ""); setArticle((current) => ({ ...current, title, slug: current.slug || to_slug(title, ""), content })); setNotice(`已通过 general 导入 ${file.name}，保存后写入后台`); } catch (error) { setNotice(`Markdown 导入失败：${error instanceof Error ? error.message : "文件无法读取"}`); } }
  async function exportMarkdown() { const filename = `${to_slug(article.title, "sindrejs-article")}.md`; try { await save_file_with_picker(article.content, { suggestedName: filename, types: [{ description: "Markdown", accept: { "text/markdown": [".md"] } }] }); setNotice("已通过 general 导出 Markdown"); } catch (error) { if (error instanceof DOMException && error.name === "AbortError") { setNotice("已取消 Markdown 导出"); return; } if (error instanceof Error && error.message.includes("File System Access")) { download_blob(article.content, filename, "text/markdown"); setNotice("当前浏览器不支持文件选择器，已改用下载方式导出 Markdown"); return; } setNotice(`Markdown 导出失败：${error instanceof Error ? error.message : "无法写入文件"}`); } }
  async function reloadArticle() { setNotice("正在重新加载当前文章…"); try { const data = await api.get<{ items: Article[] }>("/api/admin/articles"); setItems(data.items); const latest = data.items.find((item) => item.id === article.id); saveLocalDraft.cancel(); removeDraft(draftKey(article.id)); if (latest) { setArticle(latest); setSavedArticle(latest); setLocalDraft(false); } else { setArticle(blank); setSavedArticle(blank); setLocalDraft(false); } setConflict(false); setNotice("已加载服务器最新版本，本地草稿已清除"); } catch (error) { setNotice(admin_error_message(error, "重新加载")); } }
  async function saveArticle() { if (saving || !dirty) return; setSaving(true); setConflict(false); setNotice("保存中…"); try { const result = await api.post<{ item: Article }>("/api/admin/articles", article); saveLocalDraft.cancel(); setItems((current) => [result.item, ...current.filter((item) => item.id !== result.item.id)]); setArticle(result.item); setSavedArticle(result.item); removeDraft(draftKey(article.id)); setLocalDraft(false); setNotice("已通过 general 保存文章"); } catch (error) { if (error instanceof HttpError && error.status === 409) setConflict(true); setNotice(admin_error_message(error, "保存")); } finally { setSaving(false); } }
  async function deleteArticle() { if (deleting || !article.id || !window.confirm(`确定删除《${article.title}》吗？`)) return; setDeleting(true); setConflict(false); setNotice("删除中…"); try { await api.delete(`/api/admin/articles`, { data: { id: article.id, updatedAt: article.updatedAt } }); saveLocalDraft.cancel(); removeDraft(draftKey(article.id)); const next = items.filter((item) => item.id !== article.id); const selected = next[0] ?? blank; setItems(next); setArticle(selected); setSavedArticle(selected); setLocalDraft(false); setNotice("文章已删除"); } catch (error) { if (error instanceof HttpError && error.status === 409) setConflict(true); setNotice(admin_error_message(error, "删除")); } finally { setDeleting(false); } }
  function handleEditorKeyDown(event: KeyboardEvent<HTMLElement>) { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") { event.preventDefault(); void saveArticle(); } }
  return <main className="admin-shell"><AdminTopbar section="ARTICLE EDITOR" dirty={dirty} /><div className="editor-layout">
    <aside className="editor-list"><a className="editor-back" href="/admin" onClick={(event) => { if (dirty && !window.confirm("当前文章有未保存修改，确定离开吗？")) event.preventDefault(); }}><ArrowLeft size={15} />后台首页</a><div className="editor-list-title"><FileText size={16} />文章 <small>{visibleItems.length}/{items.length}</small></div><button className="editor-new" onClick={() => selectArticle(blank)}>＋ 新建文章</button><div className="editor-filters"><label><Search size={13} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索标题或 slug" /></label><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}><option value="all">全部状态</option><option value="draft">草稿</option><option value="published">已发布</option></select></div>{visibleItems.map((item) => <button key={item.id} className={`editor-item ${item.id === article.id ? "selected" : ""}`} onClick={() => selectArticle(item)}><strong>{item.title}</strong><small>{item.status === "published" ? "已发布" : "草稿"} · {item.slug}</small></button>)}{visibleItems.length === 0 && <p className="editor-empty">没有匹配文章</p>}</aside>
    <section className="editor-main" onKeyDown={handleEditorKeyDown}><div className="editor-toolbar"><div><span className="admin-kicker">ARTICLE WORKSPACE</span><h1>文章编辑</h1></div><div className="editor-actions"><button className="admin-secondary" onClick={() => void refreshArticleList()} disabled={refreshing || saving || deleting}><RefreshCw size={15} />{refreshing ? "刷新中…" : "刷新"}</button><label className="admin-secondary"><Upload size={15} />导入 Markdown<input hidden type="file" accept=".md,.markdown,text/markdown,text/plain" onChange={(event) => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) void importMarkdown(file); }} /></label><button className="admin-secondary" onClick={() => void exportMarkdown()} disabled={!article.content}><Download size={15} />导出 Markdown</button><button className="admin-secondary" onClick={() => setPreview((value) => !value)}><Eye size={15} />{preview ? "编辑" : "预览"}</button>{!dirty && article.status === "published" && article.slug && <a className="admin-secondary" href={`/articles/${article.slug}`} target="_blank" rel="noreferrer"><ExternalLink size={15} />查看文章</a>}<button className="admin-primary" onClick={() => void saveArticle()} disabled={!dirty || saving || deleting}><Save size={15} />{saving ? "保存中…" : "保存"}</button><button className="icon-danger editor-delete" onClick={() => void deleteArticle()} disabled={!article.id || saving || deleting} aria-label="删除文章"><Trash2 size={15} /></button></div></div><div className="admin-notice" role="status">{notice}{dirty && <span className="editor-dirty"> · 有未保存修改</span>}{localDraft && <button className="draft-clear" onClick={clearLocalDraft}>清除本地草稿</button>}{conflict && <button className="draft-clear" onClick={() => void reloadArticle()}>加载服务器版本</button>}</div>{preview ? <article className="article-preview"><MarkdownView source={article.content} /></article> : <div className="article-form"><label>标题<input maxLength={MAX_ARTICLE_TITLE} value={article.title} onChange={(event) => updateTitle(event.target.value)} /><small className="field-count">{article.title.length}/{MAX_ARTICLE_TITLE}</small></label><label>Slug<input maxLength={MAX_ARTICLE_SLUG} value={article.slug} onChange={(event) => update("slug", event.target.value)} /><small className="field-count">{article.slug.length}/{MAX_ARTICLE_SLUG}</small></label><label>摘要<textarea maxLength={MAX_ARTICLE_EXCERPT} value={article.excerpt} onChange={(event) => update("excerpt", event.target.value)} rows={3} /><small className="field-count">{article.excerpt.length}/{MAX_ARTICLE_EXCERPT}</small></label><label>Markdown 正文<textarea maxLength={MAX_ARTICLE_CONTENT} className="article-content" value={article.content} onChange={(event) => update("content", event.target.value)} /><small className="field-count">{article.content.length.toLocaleString()}/{MAX_ARTICLE_CONTENT.toLocaleString()} 字符</small></label><label className="editor-status">状态<select value={article.status} onChange={(event) => update("status", event.target.value as Article["status"])}><option value="draft">草稿</option><option value="published">已发布</option></select></label></div>}</section>
  </div></main>;
}
