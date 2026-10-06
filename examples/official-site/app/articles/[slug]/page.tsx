import { MarkdownView } from "sindrejs/utilsui/markdown/lite";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { load_optional } from "../../lib/storage-errors";
import { storage_path } from "../../lib/storage-path";
import { is_article_list, type Article } from "../../lib/article";

export const dynamic = "force-dynamic";

async function getPublishedArticle(slug: string) {
  const items = await load_optional(storage_path("sindrejs-official-site-articles.json"), is_article_list);
  return (items ?? []).find((item) => item.slug === slug && item.status === "published");
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  return article ? { title: `${article.title} — SindreJS`, description: article.excerpt || article.title } : { title: "文章不存在 — SindreJS" };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  if (!article) notFound();
  return <main className="public-article"><header className="public-articles-header"><a className="admin-brand" href="/">S<span>.</span> SindreJS <small>ARTICLE</small></a><a href="/articles">全部文章</a></header><article className="public-article-body"><a className="article-back" href="/articles">← 返回文章列表</a><span className="admin-kicker">{new Date(article.updatedAt).toLocaleDateString("zh-CN")}</span><h1>{article.title}</h1><p className="article-lead">{article.excerpt}</p><MarkdownView source={article.content} className="public-markdown" /></article></main>;
}
