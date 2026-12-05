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

`src/content/posts/*.md`，frontmatter 字段见 `src/content.config.ts`。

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
