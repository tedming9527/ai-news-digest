import type { Article } from "./types.js";

/**
 * 基于 URL 去重，保留首次出现的文章（反映来源优先级）
 */
export function deduplicateByUrl(articles: Article[]): Article[] {
  const seen = new Set<string>();
  const result: Article[] = [];

  for (const article of articles) {
    if (!seen.has(article.link)) {
      seen.add(article.link);
      result.push(article);
    }
  }

  const removed = articles.length - result.length;
  if (removed > 0) {
    console.log(`🔗 去重: 移除 ${removed} 篇重复文章`);
  }

  return result;
}

/**
 * 过滤最近24小时内发布的文章
 */
export function filterLast24Hours(articles: Article[]): Article[] {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  return articles.filter((article) => article.publishTime.getTime() >= cutoff);
}
