export type ArticleStatus = "draft" | "published";
export type Article = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  status: ArticleStatus;
  updatedAt: string;
};

const slug_pattern = /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u;
export const MAX_ARTICLES = 1_000;
export const MAX_ARTICLE_TITLE = 200;
export const MAX_ARTICLE_SLUG = 200;
export const MAX_ARTICLE_EXCERPT = 500;
export const MAX_ARTICLE_CONTENT = 200_000;

export function is_article(value: unknown): value is Article {
  return is_article_shape(value, false);
}

export function is_article_draft(value: unknown): value is Article {
  return is_article_shape(value, true);
}

function is_article_shape(value: unknown, allow_empty_id: boolean) {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<Article>;
  const is_new = allow_empty_id && item.id === "";
  return typeof item.id === "string" && (allow_empty_id ? item.id.length <= 100 : item.id.length > 0)
    && typeof item.title === "string" && (is_new ? item.title.length <= MAX_ARTICLE_TITLE : item.title.length > 0) && item.title.length <= MAX_ARTICLE_TITLE
    && typeof item.slug === "string" && item.slug.length <= MAX_ARTICLE_SLUG && (is_new ? !item.slug || slug_pattern.test(item.slug) : slug_pattern.test(item.slug))
    && typeof item.excerpt === "string" && item.excerpt.length <= MAX_ARTICLE_EXCERPT
    && typeof item.content === "string" && item.content.length > 0 && item.content.length <= MAX_ARTICLE_CONTENT
    && (item.status === "draft" || item.status === "published")
    && typeof item.updatedAt === "string" && (Boolean(item.updatedAt) ? Number.isFinite(Date.parse(item.updatedAt)) : is_new);
}

export function is_article_list(value: unknown): value is Article[] {
  if (!Array.isArray(value) || value.length > MAX_ARTICLES || !value.every(is_article)) return false;
  const ids = new Set(value.map((item) => item.id));
  const slugs = new Set(value.map((item) => item.slug));
  return ids.size === value.length && slugs.size === value.length;
}
