// SPDX-License-Identifier: MPL-2.0
import type { CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'posts'> | CollectionEntry<'orgPosts'>;

export interface TagInfo {
  name: string;
  count: number;
}

export interface CategoryInfo {
  name: string;
  count: number;
  url: string;
}

export interface ArchiveYear {
  year: number;
  posts: Post[];
}
