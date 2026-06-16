import type { Article } from "./types.js";

/**
 * 将文章列表格式化为 Markdown 日报
 */
export function formatDigest(articles: Article[]): string {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10); // YYYY-MM-DD
  const timeStr = now.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" });

  // 按时间倒序排列
  const sorted = [...articles].sort(
    (a, b) => b.publishTime.getTime() - a.publishTime.getTime()
  );

  // 统计来源
  const sourceSet = new Set(sorted.map((a) => a.source));

  // 日报头部
  const lines: string[] = [
    `# AI 新闻日报 - ${dateStr}`,
    "",
    `> 共收录 **${sorted.length}** 篇文章，来自 ${sourceSet.size} 个源 | 生成时间：${timeStr}`,
    "",
    "---",
    "",
    "## 📰 文章列表",
    "",
  ];

  // 每篇文章
  for (const article of sorted) {
    const timeLabel = article.publishTime.toLocaleString("zh-CN", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });

    lines.push(`### [${article.title}](${article.link})`);
    lines.push("");
    lines.push(`- **来源**：${article.source}`);
    lines.push(`- **时间**：${timeLabel}`);
    if (article.summary) {
      lines.push(`- **摘要**：${article.summary}`);
    }
    lines.push("");
    lines.push("---");
    lines.push("");
  }

  return lines.join("\n");
}
