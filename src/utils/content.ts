// SPDX-License-Identifier: MPL-2.0
import { getCollection } from 'astro:content';
import type { ArchiveYear, CategoryInfo, Post, TagInfo } from '@/types';
import { getDateYear } from './date';
import { getCategoryUrl, UNCATEGORIZED } from './url';

/**
 * Load every post. Drafts are visible while developing and excluded from
 * production builds, matching the usual Astro blog workflow.
 */
export async function getAllPosts(options: { includeDrafts?: boolean } = {}): Promise<Post[]> {
  const includeDrafts = options.includeDrafts ?? !import.meta.env.PROD;
  const isVisible = ({ data }: Post) => includeDrafts || !data.draft;

  const [markdownPosts, orgPosts] = await Promise.all([
    getCollection('posts', isVisible),
    getCollection('orgPosts', isVisible),
  ]);

  const posts = [...markdownPosts, ...orgPosts];
  const seen = new Set<string>();
  for (const post of posts) {
    if (seen.has(post.id)) {
      throw new Error(
        `Duplicate post id "${post.id}". A Markdown and an Org post share the same slug; ` +
          'rename one file or set a different slug.',
      );
    }
    seen.add(post.id);
  }

  return posts;
}

/** The date used for sorting, display and grouping. */
export function getPostDate(post: Post): Date {
  return post.data.published ?? post.data.pubDate ?? post.data.updated ?? new Date(0);
}

/** Newest first, without pinning. */
export function sortPostsByDate(posts: Post[]): Post[] {
  return [...posts].sort((a, b) => {
    const diff = getPostDate(b).getTime() - getPostDate(a).getTime();
    return diff || a.data.title.localeCompare(b.data.title, 'zh-CN');
  });
}

/** Posts for lists: pinned posts first, then newest first. */
export async function getSortedPosts(): Promise<Post[]> {
  const posts = await getAllPosts();
  return [...posts].sort((a, b) => {
    if (a.data.pinned !== b.data.pinned) return a.data.pinned ? -1 : 1;
    return getPostDate(b).getTime() - getPostDate(a).getTime();
  });
}

/** Posts for the archive: strictly chronological. */
export async function getPostsByDate(): Promise<Post[]> {
  return sortPostsByDate(await getAllPosts());
}

export function getTagList(posts: Post[]): TagInfo[] {
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const tag of post.data.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));
}

export function getCategoryList(posts: Post[]): CategoryInfo[] {
  const counts = new Map<string, number>();
  for (const post of posts) {
    const name = post.data.category?.trim() || UNCATEGORIZED;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count, url: getCategoryUrl(name) }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));
}

export function groupPostsByYear(posts: Post[]): ArchiveYear[] {
  const groups = new Map<number, Post[]>();
  for (const post of sortPostsByDate(posts)) {
    const year = getDateYear(getPostDate(post));
    const list = groups.get(year);
    if (list) list.push(post);
    else groups.set(year, [post]);
  }
  return [...groups.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([year, yearPosts]) => ({ year, posts: yearPosts }));
}

export async function getArchiveGroups(): Promise<ArchiveYear[]> {
  return groupPostsByYear(await getPostsByDate());
}

export function truncateText(text: string, maxLength: number): string {
  if (maxLength <= 0 || text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).trimEnd()}…`;
}

/** Strip common Markdown syntax so an article body can be used as a summary. */
export function getExcerpt(markdown: string, maxLength = 200): string {
  const text = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/~~~[\s\S]*?~~~/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\[[^\]]*\]/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, '')
    .replace(/^::.*$/gm, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^\s*[-*_]{3,}\s*$/gm, ' ')
    .replace(/[`*_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return truncateText(text, maxLength);
}

const IMAGE_EXTENSION = /\.(?:avif|gif|jpe?g|png|svg|webp)(?:[?#].*)?$/i;

/**
 * Cover sources must look like an URL or an image path. This filters out
 * placeholders such as `image: api`, which otherwise render a broken image.
 */
function isCoverSource(value: string): boolean {
  if (/^(?:https?:)?\/\//i.test(value) || /^data:image\//i.test(value)) return true;
  if (value.startsWith('/') || value.startsWith('./') || value.startsWith('../')) return true;
  return IMAGE_EXTENSION.test(value);
}

/** The usable cover image for a post, if it declares one. */
export function getPostCover(post: Pick<Post, 'data'>): string | undefined {
  for (const candidate of [post.data.image, post.data.cover]) {
    const src = candidate?.trim();
    if (src && isCoverSource(src)) return src;
  }
  return undefined;
}

/**
 * Frontmatter description, falling back to a cleaned excerpt from the body.
 * Pass `maxLength` for meta tags, cards and RSS.
 */
export function getPostDescription(
  post: Pick<Post, 'data'> & { body?: string },
  maxLength = 0,
): string {
  const description = post.data.description?.trim();
  if (description) return maxLength > 0 ? truncateText(description, maxLength) : description;
  return getExcerpt(post.body ?? '', maxLength > 0 ? maxLength : 200);
}
