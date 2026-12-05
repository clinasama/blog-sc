// SPDX-License-Identifier: MPL-2.0
import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { siteConfig } from '@/config';
import { getPostDate, getPostDescription, getPostsByDate } from '@/utils/content';
import { getPostUrl } from '@/utils/url';

export async function GET(context: APIContext) {
  const posts = await getPostsByDate();
  return rss({
    title: siteConfig.title,
    description: siteConfig.description,
    site: context.site ?? siteConfig.domain,
    items: posts.map((post) => ({
      title: post.data.title,
      description: getPostDescription(post, 200),
      pubDate: getPostDate(post),
      link: getPostUrl(post.id),
      categories: [post.data.category, ...post.data.tags].filter(
        (value): value is string => Boolean(value),
      ),
    })),
  });
}
