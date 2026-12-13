// SPDX-License-Identifier: MPL-2.0
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { orgPostsLoader } from './loaders/org-posts.js';

const postSchema = z.looseObject({
  title: z.string(),
  published: z.coerce.date().optional(),
  pubDate: z.coerce.date().optional(),
  updated: z.coerce.date().optional(),
  draft: z.boolean().default(false),
  description: z
    .string()
    .optional()
    .transform((value) => value?.trim() || undefined),
  tags: z
    .array(z.string())
    .default([])
    .transform((tags) => [...new Set(tags.map((tag) => tag.trim()).filter(Boolean))]),
  category: z
    .string()
    .optional()
    .transform((value) => value?.trim() || undefined),
  cover: z.string().optional(),
  image: z.string().optional(),
  pinned: z.boolean().default(false),
  slug: z.string().optional(),
  lang: z.string().optional(),
  author: z.string().optional(),
  comment: z.boolean().default(true),
  licenseName: z.string().optional(),
  licenseUrl: z.string().optional(),
  sourceLink: z.string().optional(),
  password: z.string().optional(),
  passwordHint: z.string().optional(),
});

const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
  schema: postSchema,
});

const orgPosts = defineCollection({
  loader: orgPostsLoader({ base: './src/content/posts' }),
  schema: postSchema,
});

const spec = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/spec' }),
  schema: z.looseObject({}),
});

export const collections = { posts, orgPosts, spec };
