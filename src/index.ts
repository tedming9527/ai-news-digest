import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import cron from "node-cron";
import type { RssSource } from "./types.js";
import { fetchAllSources } from "./fetcher.js";
import { deduplicateByUrl, filterLast24Hours } from "./filter.js";
import { formatDigest } from "./formatter.js";
import { generateSummaries } from "./summarizer.js";
import { sendDigest } from "./mailer.js";

// ─── RSS 源定义 ───────────────────────────────────────────────
const SOURCES: RssSource[] = [
  {
    name: "TechCrunch",
    url: "https://techcrunch.com/category/artificial-intelligence/feed/",
  },
  {
    name: "The Verge",
    url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
  },
  {
    name: "Hacker News",
    url: "https://hnrss.org/newest?q=AI&count=30",
  },
];

// ─── 输出路径 ─────────────────────────────────────────────────
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = join(__dirname, "..", "output");

// ─── 单次执行 ─────────────────────────────────────────────────
async function runOnce(): Promise<string> {
  // 1. 抓取所有源
  console.log("📡 正在抓取 RSS 源...");
  const allArticles = await fetchAllSources(SOURCES);
  console.log(`📥 共抓取 ${allArticles.length} 篇文章`);

  // 2. URL 去重
  const unique = deduplicateByUrl(allArticles);

  // 3. 过滤最近24小时
  const recent = filterLast24Hours(unique);
  console.log(`⏳ 过滤最近24小时: ${recent.length} 篇文章\n`);

  // 4. AI 生成中文摘要
  const summarized = await generateSummaries(recent);

  // 5. 生成 Markdown
  const markdown = formatDigest(summarized);

  // 6. 写入文件
  mkdirSync(OUTPUT_DIR, { recursive: true });

  const dateStr = new Date().toISOString().slice(0, 10);
  const outputPath = join(OUTPUT_DIR, `digest-${dateStr}.md`);
  writeFileSync(outputPath, markdown, "utf-8");

  console.log(`✅ 日报已生成: ${outputPath}`);

  // 7. 发送邮件
  await sendDigest(markdown);

  return outputPath;
}

// ─── 入口 ─────────────────────────────────────────────────────
async function main(): Promise<void> {
  const isCron = process.argv.includes("--cron");

  if (isCron) {
    console.log("🤖 AI 新闻聚合器启动 (Cron 模式)...\n");

    // 立即执行一次
    await runOnce();

    // 注册每天早上 8:00 执行
    cron.schedule("0 8 * * *", async () => {
      console.log(`\n⏰ 定时任务触发 - ${new Date().toLocaleString("zh-CN")}`);
      try {
        await runOnce();
      } catch (err) {
        console.error("❌ 定时任务失败:", err);
      }
    });

    console.log("\n⏰ Cron 模式已启动，每天早上 8:00 自动运行");
    console.log("（按 Ctrl+C 退出）\n");
  } else {
    console.log("🤖 AI 新闻聚合器启动...\n");
    await runOnce();
  }
}

main().catch((err) => {
  console.error("❌ 运行失败:", err);
  process.exit(1);
});
