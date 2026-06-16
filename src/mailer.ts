import { createTransport } from "nodemailer";
import { marked } from "marked";

// QQ 邮箱固定配置
const TO = "624858985@qq.com";
const FROM = "624858985@qq.com";

/**
 * 发送日报邮件。
 * 使用 QQ 邮箱 SMTP，授权码从 QQ_MAIL_AUTH_CODE 环境变量读取。
 * 未设置授权码则跳过发送。
 */
export async function sendDigest(markdown: string): Promise<void> {
  const authCode = process.env.QQ_MAIL_AUTH_CODE;

  if (!authCode) {
    console.warn("⚠️ 未设置 QQ_MAIL_AUTH_CODE，跳过邮件发送");
    return;
  }

  const transporter = createTransport({
    host: "smtp.qq.com",
    port: 465,
    secure: true, // QQ 邮箱使用 SSL
    auth: {
      user: FROM,
      pass: authCode,
    },
  });

  const dateStr = new Date().toISOString().slice(0, 10);
  const subject = `AI 新闻日报 - ${dateStr}`;
  const html = await marked.parse(markdown);

  try {
    const info = await transporter.sendMail({
      from: FROM,
      to: TO,
      subject,
      text: markdown,
      html,
    });

    console.log(`📧 邮件已发送至 ${info.accepted.join(", ")}`);
  } catch (err) {
    console.warn(
      `⚠️ 邮件发送失败: ${err instanceof Error ? err.message : err}`
    );
  }
}
