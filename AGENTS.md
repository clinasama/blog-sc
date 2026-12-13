# Agent notes

This repo is a **GitHub Template** for a Windows 8 Metro-style Astro blog.
Anyone creating a repo from it gets a working site with demo content.

## Do not

- Do not move `src/content.config.ts` into `src/content/`.
- Do not replace `post.id` with `post.slug` (Astro 7 removed `slug`).
- Do not change `glob({ base })` paths — they are relative to project root.
- Do not replace `z.looseObject()` in the post schema; it keeps unknown
  frontmatter fields and Org keywords from failing validation.
- Do not add `.org` to the Markdown glob; Org files are handled by
  `orgPostsLoader` and converted to Markdown before rendering.
- Do not render Org posts outside `context.renderMarkdown()`; that keeps
  Expressive Code, reading time and the remark/rehype plugins working.

## Where to change things

- Site metadata → `src/config/siteConfig.ts`
- Footer → `src/config/footerConfig.ts`
- Start screen tiles → `src/config/tileConfig.ts`
- Posts → `src/content/posts/*.{md,mdx}`
- Org-mode posts → `src/content/posts/*.org` (loader + converter in `src/loaders/`)
- New post generator → `scripts/new-post.js` (`pnpm new-post`)
- Tags / categories / archive → `src/pages/tags/`, `src/pages/categories/`, `src/pages/archive.astro`
- Post data helpers → `src/utils/content.ts`
- Theme → `src/styles/metro.css`, `src/styles/content.css`
- Custom remark/rehype → `src/plugins/`

## Verify

    pnpm install
    pnpm check
    pnpm build
