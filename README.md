# mosaic-site

A personal site template with a Windows 8 Start Screen UI. Built with Astro 7.

[![Use this template](https://img.shields.io/badge/Use%20this-template-blue)](https://github.com/yourusername/mosaic-site/generate)

Click **Use this template** to create your own repo. You get a working site
with demo posts — no configuration needed.

Live demo: <https://mosaic-example.netlify.app>

## Features

- Windows 8 style tile start screen with flip navigation
- Posts with `description`, `tags` and `category`
- Archive timeline grouped by year, with client-side tag/category filtering
- Tag cloud, Top 10 tag ranking and category index
- RSS feed with categories and summaries
- Giscus comments and license footer
- Configurable site footer with RSS / sitemap links and custom HTML
- Markdown/MDX and Org-mode posts with the same rendering pipeline

## Quick start

```bash
pnpm install
pnpm dev
```

Open <http://localhost:4321/>.

## Customize

| What | Where |
| --- | --- |
| Site title, description, domain, author, email, timezone, license | `src/config/siteConfig.ts` |
| Footer copyright start year and custom HTML | `src/config/footerConfig.ts` |
| Start screen tiles | `src/config/tileConfig.ts` |
| Comments (Giscus) | `src/config/commentConfig.ts` |
| Posts | `src/content/posts/*.{md,mdx,org}` |
| About / Friends page | `src/content/spec/*.md` |
| Theme colors, fonts | `src/styles/metro.css` |
| Shared content page styles | `src/styles/content.css` |
| Custom remark/rehype | `src/plugins/` |

## Post frontmatter

```yaml
---
title: My First Blog Post
published: 2026-01-15
description: A short summary used by cards, post pages, RSS and meta tags.
tags: [Astro, Blog]
category: Tutorial
draft: false
---
```

- Missing `description` falls back to an excerpt from the article body.
- Tags are trimmed, de-duplicated and empty values are removed.
- Missing `category` is grouped as “未分类”.
- Drafts are visible in `pnpm dev` and excluded from production builds.

## Org-mode posts

Org files are picked up from the same directory and use Org keywords instead of
YAML frontmatter:

```org
#+TITLE: My Org post
#+DATE: 2026-12-13
#+DESCRIPTION: A short summary used by cards and RSS.
#+TAGS: Astro Org
#+CATEGORY: Tutorial
#+DRAFT: false
#+SLUG: my-org-post

* First section
Some text with *bold*, /italic/ and a [[https://astro.build][link]].
```

Create a post from the command line:

```bash
pnpm new-post "My new post"        # Markdown, the default
pnpm new-post --org "我的文章"      # Org-mode
pnpm new-post drafts/hello.org     # Org-mode in a subdirectory
```

Org posts are parsed with `uniorg`, converted to Markdown and rendered through
the same Astro pipeline as regular posts, so code highlighting, reading time,
image lightbox, tags, categories, archive and RSS all keep working. See
[configuration](docs/configuration.md#org-mode) for the supported keywords and
syntax.

## Content pages

- `/posts/` — article tiles with category, date and description
- `/archive/` — year timeline with `?tag=`, `?category=` and `?uncategorized=true` filters
- `/tags/` — all tags, counts and Top 10 ranking
- `/categories/` — category cards with post counts

## Enabling comments

1. Visit <https://giscus.app> and configure your repository.
2. Copy the generated `data-repo-id` and `data-category-id`.
3. Paste them into `src/config/commentConfig.ts` and set `enabled: true`.

## License

Source code and demo content: MPL-2.0.
