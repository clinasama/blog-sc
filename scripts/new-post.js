#!/usr/bin/env node
// SPDX-License-Identifier: MPL-2.0

/**
 * Create a new post file.
 *
 * Usage:
 *   pnpm new-post "My new post"
 *   pnpm new-post --org "用 Org-mode 写文章"
 *   pnpm new-post drafts/my-post.org
 *
 * Markdown is the default format. Pass --org (or use an .org filename) to
 * create an Org-mode post.
 */

import fs from 'node:fs';
import path from 'node:path';
import { pinyin } from 'pinyin-pro';

const POSTS_DIR = './src/content/posts';
const SUPPORTED_EXTENSIONS = new Set(['.md', '.mdx', '.org']);
const CJK_RUN = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]+/g;

const args = process.argv.slice(2);

if (args.includes('--help') || args.includes('-h') || args.length === 0) {
  printUsage();
  process.exit(args.length === 0 ? 1 : 0);
}

const positional = args.filter((arg) => !arg.startsWith('-'));
if (positional.length === 0) {
  printUsage();
  process.exit(1);
}

const input = positional.join(' ').trim();
const originalExtension = path.extname(input);
const inputExtension = originalExtension.toLowerCase();
const hasSupportedExtension = SUPPORTED_EXTENSIONS.has(inputExtension);

const extension = hasSupportedExtension
  ? inputExtension
  : args.includes('--org') || args.includes('-o')
    ? '.org'
    : args.includes('--mdx')
      ? '.mdx'
      : '.md';
const fileName = hasSupportedExtension
  ? `${input.slice(0, -originalExtension.length)}${inputExtension}`
  : `${input}${extension}`;
const postsRoot = path.resolve(POSTS_DIR);
const fullPath = path.resolve(postsRoot, fileName);

if (!fullPath.startsWith(`${postsRoot}${path.sep}`)) {
  console.error('Error: the post must stay inside src/content/posts.');
  process.exit(1);
}

if (fs.existsSync(fullPath)) {
  console.error(`Error: ${fullPath} already exists.`);
  process.exit(1);
}

const title = path.basename(fileName, path.extname(fileName));
const slug = slugify(fileName.slice(0, -path.extname(fileName).length));
if (!slug) {
  console.error('Error: could not generate a slug. Use a filename containing letters or numbers.');
  process.exit(1);
}

const date = getDate();
const content = extension === '.org'
  ? orgTemplate({ title, date, slug })
  : markdownTemplate({ title, date, slug });

fs.mkdirSync(path.dirname(fullPath), { recursive: true });
fs.writeFileSync(fullPath, content, 'utf8');

console.log(`Created ${path.relative(process.cwd(), fullPath)}`);

function getDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function slugify(value) {
  return value
    .split('/')
    .map((segment) => {
      const transliterated = segment.replace(CJK_RUN, (match) => {
        const syllables = pinyin(match, { toneType: 'none', type: 'array' }).filter(Boolean);
        return `-${syllables.join('-')}-`;
      });

      return transliterated
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
    })
    .filter(Boolean)
    .join('/')
    .replace(/\/index$/, '');
}

function markdownTemplate({ title: postTitle, date: published, slug: postSlug }) {
  return `---
title: ${JSON.stringify(postTitle)}
published: ${published}
description: ''
tags: []
category: ''
draft: false
slug: ${postSlug}
---

`;
}

function orgTemplate({ title: postTitle, date: published, slug: postSlug }) {
  return `#+TITLE: ${postTitle}
#+DATE: ${published}
#+DESCRIPTION:
#+TAGS:
#+CATEGORY:
#+DRAFT: false
#+SLUG: ${postSlug}

`;
}

function printUsage() {
  console.log(`Usage: pnpm new-post [--org | --mdx] <filename>

Examples:
  pnpm new-post "My new post"          Create src/content/posts/My new post.md
  pnpm new-post --org "用 Org 写文章"   Create an Org-mode post
  pnpm new-post drafts/hello.org       Create an Org post in a subdirectory

File names are converted to lowercase pinyin slugs; Chinese characters work.`);
}
