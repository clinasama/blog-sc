// SPDX-License-Identifier: MPL-2.0

/** Label used for posts that do not declare a category. */
export const UNCATEGORIZED = '未分类';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Prefix a root-relative path with Astro's configured base path. */
export function withBase(path: string): string {
  if (/^[a-z][a-z0-9+.-]*:/i.test(path) || path.startsWith('//')) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalized}`;
}

export function getPostUrl(id: string): string {
  const slug = id.replace(/\.(?:md|mdx|markdown)$/i, '');
  return withBase(`/posts/${slug}/`);
}

export function getTagUrl(tag: string): string {
  const value = tag.trim();
  if (!value) return withBase('/archive/');
  return withBase(`/archive/?tag=${encodeURIComponent(value)}`);
}

export function getCategoryUrl(category?: string | null): string {
  const value = category?.trim();
  if (!value || value === UNCATEGORIZED) {
    return withBase('/archive/?uncategorized=true');
  }
  return withBase(`/archive/?category=${encodeURIComponent(value)}`);
}
