import Parser from "rss-parser";
import type { Article, RssSource } from "./types.js";

const parser = new Parser();

/**
 * 清洗文章描述文本：
 * - 去除 HTML 标签
 * - 去除 hnrss 的元数据行（Article URL、Comments URL、Points 等）
 * - 合并空白字符
 */
export function cleanDescription(raw: string): string {
  // 去 HTML 标签
  let text = raw.replace(/<[^>]*>/g, " ");
  // 去 hnrss 元数据行
  text = text
    .replace(/Article URL:\s*\S+/gi, "")
    .replace(/Comments URL:\s*\S+/gi, "")
    .replace(/Points:\s*\d+/gi, "")
    .replace(/# Comments:\s*\d+/gi, "");
  // 合并空白
  text = text.replace(/\s+/g, " ").trim();
  return text;
}

/**
 * 从单个 RSS 源抓取并解析文章
 */
async function fetchSingleSource(source: RssSource): Promise<Article[]> {
  console.log(`  正在抓取 ${source.name}...`);

  const feed = await parser.parseURL(source.url);

  const articles: Article[] = [];

  for (const item of feed.items ?? []) {
    // 跳过没有标题或链接的文章
    if (!item.title || !item.link) continue;

    // 解析发布时间
    const publishTime = item.pubDate ? new Date(item.pubDate) : item.isoDate ? new Date(item.isoDate) : null;
    if (!publishTime || isNaN(publishTime.getTime())) continue;

    // 提取原始描述（保留 HTML 等原始内容，供 AI 总结使用）
    const rawDescription = item.contentSnippet ?? item.content ?? item.summary ?? "";

    articles.push({
      title: item.title,
      link: item.link,
      publishTime,
      source: source.name,
      summary: "", // 稍后由 AI 摘要填充
      rawDescription,
    });
  }

  console.log(`  ${source.name}: 获取到 ${articles.length} 篇文章`);
  return articles;
}

/**
 * 并行抓取所有 RSS 源，单个源失败不阻塞其他源
 */
export async function fetchAllSources(sources: RssSource[]): Promise<Article[]> {
  const results = await Promise.allSettled(
    sources.map((source) => fetchSingleSource(source))
  );

  const allArticles: Article[] = [];

  for (let i = 0; i < results.length; i++) {
    const result = results[i];
    if (result.status === "fulfilled") {
      allArticles.push(...result.value);
    } else {
      console.warn(`  ⚠️ ${sources[i].name} 抓取失败: ${result.reason}`);
    }
  }

  return allArticles;
}
