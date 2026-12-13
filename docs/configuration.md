# Configuration

## 站点信息

`src/config/siteConfig.ts`：标题、描述、域名、作者、邮箱、GitHub、时区与默认许可协议。

`timezone` 只影响带具体时间的日期；只写 `YYYY-MM-DD` 的日期会按原日历日期显示，不会被时区平移。

## 页脚

`src/config/footerConfig.ts`：

- `since`：版权起始年份。设置为 `2024` 时显示为 `© 2024–2026`；省略则只显示当前年份。
- `customHtml`：显示在版权行上方的自定义 HTML，可用于 ICP 备案、徽标等，仅放自己信任的内容。

页脚默认包含 RSS、Sitemap 与 “Powered by Astro & Mosaic”。结构和样式分别在 `src/components/Footer.astro` 与 `src/styles/metro.css` 中维护。

## 磁贴

`src/config/tileConfig.ts`：首页每一块磁贴的 `label` / `icon` / `href` / `size` / `color`。

## 文章

`src/content/posts/*.{md,mdx,org}`，字段定义见 `src/content.config.ts`。Markdown 使用 YAML frontmatter，Org 使用 `#+KEYWORD:`。

与文章组织相关的字段：

```yaml
---
title: 文章标题
published: 2026-01-15
description: 列表、文章页、RSS 与 meta description 使用的摘要
tags: [Astro, 博客]
category: 教程
---
```

- `description` 为空时会自动从正文提取摘要。
- `tags` 会自动去除首尾空格、空标签与重复项。
- `category` 为空时归入“未分类”。
- `draft: true` 的文章在开发环境可见，生产构建时自动排除。

### Org-mode

把 `.org` 文件放进 `src/content/posts/` 即可，无需额外配置：

```org
#+TITLE: 文章标题
#+DATE: 2026-12-13
#+DESCRIPTION: 列表、文章页与 RSS 使用的摘要
#+TAGS: Astro 博客
#+CATEGORY: 教程
#+DRAFT: false
#+SLUG: my-post

* 第一节
正文支持 *粗体* 、 /斜体/ 、 _下划线_ 、 +删除线+ 、 ~代码~ 与 [[https://astro.build][链接]]。
```

Org 的标记符号两侧通常需要空格；在中文里写成 “*粗体* 、” 这类形式即可。

可用关键字：

| Org 关键字 | 字段 | 说明 |
| --- | --- | --- |
| `TITLE` | `title` | 可选；缺失时回退为文件名 |
| `DATE` / `PUBLISHED` | `published` | 支持 `2026-12-13`、`<2026-12-13 Sun>`、`[2026-12-13 10:30]` |
| `UPDATED` | `updated` | 更新时间 |
| `DESCRIPTION` / `SUMMARY` | `description` | 为空时自动从正文提取 |
| `TAGS` / `FILETAGS` | `tags` | 空格或冒号分隔，自动去重 |
| `CATEGORY` | `category` | 为空时归入“未分类” |
| `COVER` / `IMAGE` | 封面 | 图片 URL 或路径 |
| `DRAFT` | `draft` | `true` / `false` |
| `PINNED` | `pinned` | 是否置顶 |
| `SLUG` | `slug` | 自定义文章 ID / URL |
| `AUTHOR` | `author` | 覆盖站点作者 |
| `COMMENT` / `COMMENTS` | `comment` | 是否显示评论 |
| `LICENSE_NAME` / `LICENSE_URL` | 许可协议 | 覆盖默认许可协议 |
| `SOURCE_LINK` / `SOURCE` | 原文链接 | 显示在许可信息中 |

可以用 `#+CAPTION:` 给代码块加标题。Org 正文会被转换成 Markdown 后交给 Astro 渲染，因此代码高亮、阅读时间、图片灯箱、Repo Card、标签、分类、归档与 RSS 都和 Markdown 文章一致。

- 链接其他文章：`[[file:other-post.org][另一篇文章]]` 会生成 `/posts/other-post/`。
- 图片：`[[file:./images/photo.png]]` 会走 Astro 图片优化与灯箱；远程图片写 `[[https://example.com/photo.png]]`。
- 仓库卡片：`[[repo:github/owner/repo][repo]]`。
- 原始 HTML：`#+BEGIN_EXPORT html` … `#+END_EXPORT`。
- 脚注、上下标、任务列表、表格、引用块和 `#+BEGIN_NOTE` 等特殊块也可用（特殊块显示为引用块）。
- 解析与转换分别在 `src/loaders/org-posts.js` 与 `src/loaders/org-to-markdown.js`。

新建文章：

```bash
pnpm new-post "My new post"     # 默认 Markdown
pnpm new-post --org "我的文章"   # Org-mode
```

## 归档 / 标签 / 分类

- `/archive/`：按年份归档，支持 `?tag=`、`?category=`、`?uncategorized=true` 筛选。
- `/tags/`：全部标签与 Top 10 排行。
- `/categories/`：分类卡片与文章数量。

文章页的标签、分类会链接到对应的归档筛选。新增文章后这些页面会自动更新，无需手动维护。

## 主题

`src/styles/metro.css` 顶部的 CSS 变量；文章、归档、标签、分类页面的共用样式在 `src/styles/content.css`。

## 扩展

- 自定义 remark/rehype 插件放 `src/plugins/`，在 `astro.config.mjs` 注册
- 文章数据、标签、分类、归档逻辑放 `src/utils/content.ts`
- 日期格式化放 `src/utils/date.ts`
- 站内 URL 生成放 `src/utils/url.ts`
