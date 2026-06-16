import Anthropic from "@anthropic-ai/sdk";
import type { Article } from "./types.js";
import { cleanDescription } from "./fetcher.js";

/** 并发上限 */
const CONCURRENCY = 5;

/**
 * 调用 Claude API 为单篇文章生成中文摘要
 * 失败时回退到清洗后的 description 截断
 */
async function summarizeOne(
  client: Anthropic,
  article: Article
): Promise<string> {
  // 清洗原始描述作为 prompt 输入
  const cleanedDesc = cleanDescription(article.rawDescription);

  // 构建 prompt：有描述用描述，没描述纯靠标题推断
  const hasDesc = cleanedDesc.length > 0;
  const userContent = hasDesc
    ? `标题：${article.title}\n描述：${cleanedDesc}`
    : `标题：${article.title}`;

  const systemPrompt = hasDesc
    ? "你是一个AI新闻编辑。根据用户提供的文章标题和描述，用中文总结文章核心内容（一句话，不超过80字）。必须使用中文输出，只输出总结本身，不要加任何前缀、引号或说明。"
    : "你是一个AI新闻编辑。根据用户提供的文章标题，推断文章内容并用中文概括（一句话，不超过80字）。必须使用中文输出，只输出总结本身，不要加任何前缀、引号或说明。";

  try {
    const response = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 200,
      system: systemPrompt,
      messages: [{ role: "user", content: userContent }],
    });

    const text = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("")
      .trim();

    // 去掉可能出现的引号包裹
    const cleaned = text.replace(/^["'「【《]/, "").replace(/["'」】》]$/, "");

    return cleaned || fallbackSummary(cleanedDesc);
  } catch (err) {
    console.warn(
      `  ⚠️ AI 摘要失败 [${article.title.slice(0, 30)}...]: ${err instanceof Error ? err.message : err}`
    );
    return fallbackSummary(cleanedDesc);
  }
}

/**
 * 回退方案：清洗后的 description 截取前100字
 */
function fallbackSummary(cleanedDesc: string): string {
  if (!cleanedDesc) return "";
  return cleanedDesc.length > 100
    ? cleanedDesc.slice(0, 100) + "..."
    : cleanedDesc;
}

/**
 * 批量生成 AI 摘要（带并发控制）
 */
export async function generateSummaries(articles: Article[]): Promise<Article[]> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.warn("⚠️ 未设置 ANTHROPIC_API_KEY，使用 description 截取作为摘要");
    // 无 API Key 时全部回退
    for (const article of articles) {
      article.summary = fallbackSummary(cleanDescription(article.rawDescription));
    }
    return articles;
  }

  const client = new Anthropic({ apiKey });

  console.log(
    `🤖 正在用 AI 生成 ${articles.length} 篇文章的中文摘要... (并发: ${CONCURRENCY})\n`
  );

  let completed = 0;

  // 并发控制：每次取 CONCURRENCY 篇并行处理
  for (let i = 0; i < articles.length; i += CONCURRENCY) {
    const batch = articles.slice(i, i + CONCURRENCY);
    const summaries = await Promise.all(
      batch.map((article) => summarizeOne(client, article))
    );

    for (let j = 0; j < batch.length; j++) {
      batch[j].summary = summaries[j];
      completed++;
      process.stdout.write(
        `\r  进度: ${completed}/${articles.length}`
      );
    }
  }

  console.log("\n");
  return articles;
}
