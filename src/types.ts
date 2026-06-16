export interface RssSource {
  /** 来源显示名称（中文） */
  name: string;
  /** RSS 订阅地址 */
  url: string;
}

export interface Article {
  /** 文章标题 */
  title: string;
  /** 文章链接 */
  link: string;
  /** 发布时间 */
  publishTime: Date;
  /** 来源名称 */
  source: string;
  /** AI 生成的中文摘要 */
  summary: string;
  /** 原始描述文本（供 AI 总结使用，不进入最终输出） */
  rawDescription: string;
}
