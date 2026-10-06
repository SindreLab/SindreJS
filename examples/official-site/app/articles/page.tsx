import { load_optional } from "../lib/storage-errors";
import { storage_path } from "../lib/storage-path";
import { is_article_list, type Article } from "../lib/article";

export const dynamic = "force-dynamic";

async function publishedArticles() { const items = await load_optional(storage_path("sindrejs-official-site-articles.json"), is_article_list); return (items ?? []).filter((item) => item.status === "published"); }

export default async function ArticlesPage() {
  const items = await publishedArticles();
  return <main className="public-articles"><header className="public-articles-header"><a className="admin-brand" href="/">S<span>.</span> SindreJS <small>ARTICLES</small></a><a href="/">返回官网</a></header><section className="public-articles-inner"><span className="admin-kicker">SINDREJS NOTES</span><h1>文章</h1><p>从真实项目中整理模块设计、工程实践与使用经验。</p>{items.length ? <div className="article-card-grid">{items.map((item) => <a className="article-card" href={`/articles/${item.slug}`} key={item.id}><span>{new Date(item.updatedAt).toLocaleDateString("zh-CN")}</span><h2>{item.title}</h2><p>{item.excerpt}</p><strong>阅读文章 →</strong></a>)}</div> : <div className="article-empty">还没有发布文章，登录后台后将草稿状态改为“已发布”。</div>}</section></main>;
}
