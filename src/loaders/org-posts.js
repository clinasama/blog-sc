// SPDX-License-Identifier: MPL-2.0

/**
 * Astro content loader for Org-mode posts.
 *
 * Org files live next to Markdown posts in `src/content/posts`. The loader
 * extracts `#+KEYWORD` metadata, converts the body to Markdown and hands that
 * Markdown to Astro's configured renderer so Org posts get the same plugins,
 * syntax highlighting and reading time as regular posts.
 */

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { unified } from 'unified';
import uniorgParse from 'uniorg-parse';
import { extractKeywords } from 'uniorg-extract-keywords';
import { VFile } from 'vfile';
import { orgToMarkdown } from './org-to-markdown.js';

const ORG_EXTENSION = '.org';

/**
 * @param {{ base?: string }} [options]
 * @returns {import('astro/loaders').Loader}
 */
export function orgPostsLoader(options = {}) {
  const base = options.base ?? './src/content/posts';

  return {
    name: 'org-posts-loader',
    /** @param {import('astro/loaders').LoaderContext} context */
    load: async (context) => {
      const baseUrl = new URL(base.endsWith('/') ? base : `${base}/`, context.config.root);
      const basePath = fileURLToPath(baseUrl);
      const postUrlBase = `${context.config.base.replace(/\/$/, '')}/posts`;
      const store = context.store;
      const untouched = new Set(store.keys());
      const fileToId = new Map();
      const seenIds = new Map();

      /** @param {string} filePath @param {string} [oldId] */
      async function syncFile(filePath, oldId) {
        const relativePath = path.relative(basePath, filePath).split(path.sep).join('/');
        const contents = await fs.readFile(filePath, 'utf8');
        const fileUrl = pathToFileURL(filePath);

        const processor = unified().use(uniorgParse).use(extractKeywords);
        const vfile = new VFile({ value: contents, path: filePath });
        const tree = processor.runSync(processor.parse(vfile), vfile);
        const keywords = /** @type {Record<string, string>} */ (vfile.data ?? {});

        const rawData = buildData(keywords, relativePath);
        // Mirror Astro's glob loader: an explicit slug wins, otherwise use the
        // base-relative path without its extension or trailing `/index`.
        const id = rawData.slug
          ? String(rawData.slug)
          : relativePath
              .slice(0, -ORG_EXTENSION.length)
              .replace(/\/index$/, '');

        const previousFile = seenIds.get(id);
        if (previousFile && previousFile !== filePath) {
          throw new Error(
            `Duplicate Org post id "${id}" in ${previousFile} and ${filePath}. ` +
              'Set a different #+SLUG in one of the files.',
          );
        }
        seenIds.set(id, filePath);

        if (oldId && oldId !== id) store.delete(oldId);
        untouched.delete(id);
        fileToId.set(filePath, id);

        const markdown = orgToMarkdown(tree, {
          sourcePath: filePath,
          basePath,
          postUrlBase,
        });

        // `renderMarkdown` parses YAML frontmatter from the source. A document
        // that starts with a horizontal rule must not be mistaken for it.
        const renderSource = /^\s*(?:---|\+\+\+)/.test(markdown)
          ? `<!-- org -->\n\n${markdown}`
          : markdown;

        const rendered = await context.renderMarkdown(renderSource, { fileURL: fileUrl });
        const data = await context.parseData({ id, data: rawData, filePath });

        store.set({
          id,
          data,
          body: markdown,
          filePath: path.relative(fileURLToPath(context.config.root), filePath).split(path.sep).join('/'),
          digest: context.generateDigest(contents),
          rendered,
          assetImports: rendered.metadata?.imagePaths,
        });
      }

      const orgFiles = await findOrgFiles(basePath);
      await Promise.all(
        orgFiles.map((filePath) =>
          syncFile(filePath).catch((error) => {
            throw new Error(`Failed to load Org post ${filePath}: ${error.message}`, {
              cause: error,
            });
          }),
        ),
      );

      for (const id of untouched) store.delete(id);

      if (!context.watcher) return;

      context.watcher.add(basePath);

      /** @param {string} filePath */
      const isOrgFile = (filePath) => {
        const relative = path.relative(basePath, filePath);
        return !!relative && !relative.startsWith('..') && relative.endsWith(ORG_EXTENSION);
      };

      /** @param {string} filePath */
      const onChange = async (filePath) => {
        if (!isOrgFile(filePath)) return;
        try {
          await syncFile(filePath, fileToId.get(filePath));
          context.logger.info(`Reloaded Org post ${path.relative(basePath, filePath)}`);
        } catch (error) {
          context.logger.error(
            `Failed to reload Org post ${path.relative(basePath, filePath)}: ${error.message}`,
          );
        }
      };

      context.watcher.on('add', onChange);
      context.watcher.on('change', onChange);
      context.watcher.on('unlink', (filePath) => {
        if (!isOrgFile(filePath)) return;
        const id = fileToId.get(filePath);
        if (!id) return;
        store.delete(id);
        fileToId.delete(filePath);
      });
    },
  };
}

/**
 * @param {string} directory
 * @returns {Promise<string[]>}
 */
async function findOrgFiles(directory) {
  let entries;
  try {
    entries = await fs.readdir(directory, { recursive: true, withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }

  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(ORG_EXTENSION))
    .map((entry) => path.join(entry.parentPath ?? entry.path, entry.name));
}

/**
 * @param {Record<string, string>} keywords
 * @param {string} relativePath
 */
function buildData(keywords, relativePath) {
  const get = (...keys) => {
    for (const key of keys) {
      const value = keywords[key.toLowerCase()];
      if (value !== undefined && String(value).trim() !== '') return String(value);
    }
    return undefined;
  };

  const fallbackTitle = path.basename(relativePath, ORG_EXTENSION);

  return {
    title: get('title') ?? fallbackTitle,
    published: parseDate(get('date', 'published', 'pubdate')),
    pubDate: parseDate(get('pubdate')),
    updated: parseDate(get('updated')),
    description: get('description', 'summary', 'abstract'),
    tags: parseTags(get('tags', 'filetags')),
    category: get('category'),
    cover: get('cover'),
    image: get('image'),
    draft: parseBoolean(get('draft')) ?? false,
    pinned: parseBoolean(get('pinned')) ?? false,
    slug: get('slug'),
    lang: get('lang', 'language'),
    author: get('author'),
    comment: parseBoolean(get('comment', 'comments')),
    licenseName: get('license_name', 'licensename'),
    licenseUrl: get('license_url', 'licenseurl'),
    sourceLink: get('source_link', 'sourcelink', 'source'),
    password: get('password'),
    passwordHint: get('password_hint', 'passwordhint'),
  };
}

/**
 * @param {string | undefined} value
 */
function parseBoolean(value) {
  if (value == null) return undefined;
  const normalized = String(value).trim().toLowerCase();
  if (['true', 'yes', 'y', 'on', '1', 't'].includes(normalized)) return true;
  if (['false', 'no', 'n', 'off', '0', 'nil'].includes(normalized)) return false;
  return undefined;
}

/**
 * @param {string | undefined} value
 */
function parseTags(value) {
  if (!value) return [];
  return String(value)
    .trim()
    .replace(/^:+|:+$/g, '')
    .split(/[\s,]+/)
    .flatMap((part) => part.split(':'))
    .map((tag) => tag.trim())
    .filter(Boolean);
}

/**
 * Accept plain Org dates as well as active/inactive timestamps such as
 * `<2026-12-13 Sun>` or `[2026-12-13 10:30]`.
 *
 * @param {string | undefined} value
 */
function parseDate(value) {
  if (!value) return undefined;
  const date = String(value).match(/(\d{4})-(\d{2})-(\d{2})/);
  if (!date) return undefined;
  const time = String(value).match(/\b(\d{1,2}):(\d{2})\b/);
  const [, year, month, day] = date;
  if (!time) return `${year}-${month}-${day}`;
  return `${year}-${month}-${day}T${time[1].padStart(2, '0')}:${time[2]}:00`;
}
