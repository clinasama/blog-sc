// SPDX-License-Identifier: MPL-2.0

/**
 * Convert a uniorg syntax tree to Markdown.
 *
 * The conversion deliberately targets the Markdown pipeline instead of
 * emitting HTML directly: Astro can then reuse its configured remark/rehype
 * plugins, Expressive Code and the existing reading-time plugin for Org posts.
 */

import path from 'node:path';

const IMAGE_EXTENSION = /\.(?:avif|gif|jpe?g|png|svg|webp)$/i;
const POST_EXTENSION = /\.(?:org|md|mdx)$/i;
const ESCAPABLE_TEXT = /([\\`*_[\]<>~])/g;
const ORG_ESCAPE = /\\([\\`*_[\]<>~|])/g;

/**
 * @param {import('uniorg').OrgNode} tree
 * @param {{ sourcePath?: string, basePath?: string, postUrlBase?: string }} [options]
 * @returns {string}
 */
export function orgToMarkdown(tree, options = {}) {
  const ctx = createContext(options);

  const blocks = (tree?.children ?? [])
    .map((node) => renderBlock(node, ctx))
    .filter(Boolean);

  return `${blocks.join('\n\n').trim()}\n`;
}

/**
 * @param {import('uniorg').OrgNode} node
 * @param {ReturnType<typeof createContext>} ctx
 * @returns {string}
 */
function renderBlock(node, ctx) {
  switch (node.type) {
    case 'org-data':
    case 'section': {
      const headline = node.children?.find((child) => child.type === 'headline');
      if (headline?.commented) return '';
      return (node.children ?? [])
        .map((child) => renderBlock(child, ctx))
        .filter(Boolean)
        .join('\n\n');
    }

    case 'headline': {
      // Org level 1 is the article's top section. The post title is already
      // rendered as <h1>, so start at h2 to keep a single h1 per page.
      const level = Math.min(Math.max((node.level ?? 1) + 1, 2), 6);
      const title = inline(node.children, ctx).trim();
      return title ? `${'#'.repeat(level)} ${title}` : '';
    }

    case 'paragraph': {
      const text = inline(node.children, ctx).trim();
      return text ? protectBlockStart(text) : '';
    }

    case 'plain-list':
      return renderList(node, ctx);

    case 'list-item':
      return (node.children ?? [])
        .map((child) => renderBlock(child, ctx))
        .filter(Boolean)
        .join('\n\n');

    case 'src-block': {
      const caption = affiliatedText(node, 'CAPTION');
      const meta = caption ? ` title="${escapeAttribute(caption)}"` : '';
      return fencedCode(node.value, node.language || (caption ? 'text' : ''), meta);
    }

    case 'example-block':
    case 'fixed-width':
      return fencedCode(node.value, '', '');

    case 'quote-block':
      return blockquote(renderChildren(node, ctx));

    case 'special-block': {
      const label = String(node.blockType ?? '')
        .toLowerCase()
        .replace(/^\w/, (char) => char.toUpperCase());
      const body = renderChildren(node, ctx);
      return blockquote(label ? `**${label}**\n\n${body}` : body);
    }

    case 'table':
      return renderTable(node, ctx);

    case 'horizontal-rule':
      return '---';

    case 'footnote-definition': {
      const body = renderChildren(node, ctx);
      return `[^${node.label}]: ${body.replace(/\n/g, '\n    ')}`;
    }

    case 'latex-environment': {
      const value = String(node.value ?? '').trim();
      return value ? `$$\n${value}\n$$` : '';
    }

    case 'export-block': {
      const value = String(node.value ?? '').trim();
      if (!value) return '';
      if (String(node.backend ?? '').toLowerCase() === 'html') return value;
      return fencedCode(value, node.backend || '', '');
    }

    case 'center-block':
    case 'dynamic-block':
      return renderChildren(node, ctx);

    case 'verse-block':
      return inline(node.children, ctx, { preserveNewlines: true });

    case 'comment':
    case 'comment-block':
    case 'drawer':
    case 'keyword':
    case 'node-property':
    case 'planning':
    case 'property-drawer':
      return '';

    default:
      if (node.children?.length) return renderChildren(node, ctx);
      if (typeof node.value === 'string') return protectBlockStart(escapeText(node.value).trim());
      return '';
  }
}

/**
 * @param {import('uniorg').OrgNode} node
 * @param {ReturnType<typeof createContext>} ctx
 */
function renderChildren(node, ctx) {
  return (node.children ?? [])
    .map((child) => renderBlock(child, ctx))
    .filter(Boolean)
    .join('\n\n');
}

/**
 * @param {import('uniorg').OrgNode} node
 * @param {ReturnType<typeof createContext>} ctx
 * @returns {string}
 */
function renderList(node, ctx) {
  const items = node.children ?? [];
  const groups = [];

  for (const item of items) {
    const ordered =
      /^\d+[.)]\s/.test(item.bullet ?? '') ||
      (node.listType === 'ordered' && !/^[-+*]\s/.test(item.bullet ?? ''));
    const last = groups.at(-1);
    if (last?.ordered === ordered) last.items.push(item);
    else groups.push({ ordered, items: [item] });
  }

  return groups
    .map((group) => {
      let previous = 0;
      return group.items
        .map((item) => {
          const counter = group.ordered ? listCounter(item) ?? previous + 1 : 0;
          if (group.ordered) previous = counter;
          return renderListItem(item, ctx, group.ordered, counter);
        })
        .join('\n');
    })
    .join('\n\n');
}

/**
 * Read the number of an ordered Org list item, if present.
 *
 * @param {import('uniorg').OrgNode} item
 */
function listCounter(item) {
  const match = String(item.bullet ?? '').match(/^(\d+)[.)]\s/);
  return match ? Number(match[1]) : undefined;
}

/**
 * @param {import('uniorg').OrgNode} item
 * @param {ReturnType<typeof createContext>} ctx
 * @param {boolean} ordered
 * @param {number} number
 */
function renderListItem(item, ctx, ordered, number) {
  const marker = ordered ? `${number || 1}. ` : '- ';
  const checkbox =
    item.checkbox === 'on' ? '[x] ' : item.checkbox === 'off' || item.checkbox === 'trans' ? '[ ] ' : '';
  const prefix = `${marker}${checkbox}`;
  const tagNode = (item.children ?? []).find((child) => child.type === 'list-item-tag');
  const tag = tagNode ? inline(tagNode.children, ctx).trim() : '';

  let content = '';
  for (const child of item.children ?? []) {
    if (child.type === 'list-item-tag') continue;
    const rendered = renderBlock(child, ctx);
    if (!rendered) continue;
    // A nested list belongs directly under the item text; separate paragraphs
    // still need a blank line.
    const separator = content ? (child.type === 'plain-list' ? '\n' : '\n\n') : '';
    content += separator + rendered;
  }
  content = content.replace(/\n+$/, '');
  if (tag && content) content = `**${tag}** — ${content}`;

  if (!content) return marker.trimEnd();

  const indent = ' '.repeat(prefix.length);
  return content
    .split('\n')
    .map((line, lineIndex) => {
      if (lineIndex === 0) return prefix + line;
      return line ? indent + line : '';
    })
    .join('\n');
}

/**
 * @param {import('uniorg').OrgNode} node
 * @param {ReturnType<typeof createContext>} ctx
 * @returns {string}
 */
function renderTable(node, ctx) {
  const rows = (node.children ?? []).filter((row) => row.type === 'table-row');
  const standard = rows.filter((row) => row.rowType !== 'rule');
  if (!standard.length) return '';

  const hasHeaderRule = rows.some((row, index) => row.rowType === 'rule' && index > 0);
  const header = hasHeaderRule ? standard[0] : null;
  const body = hasHeaderRule ? standard.slice(1) : standard;
  const columnCount = Math.max(
    ...standard.map((row) => (row.children ?? []).length),
    1,
  );

  const headerCells = header
    ? (header.children ?? []).map((cell) => tableCell(cell, ctx))
    : Array.from({ length: columnCount }, () => '');
  const separator = Array.from({ length: columnCount }, () => '---');

  const lines = [
    `| ${headerCells.join(' | ')} |`,
    `| ${separator.join(' | ')} |`,
    ...body.map(
      (row) => `| ${(row.children ?? []).map((cell) => tableCell(cell, ctx)).join(' | ')} |`,
    ),
  ];

  return lines.join('\n');
}

/**
 * @param {import('uniorg').OrgNode} cell
 * @param {ReturnType<typeof createContext>} ctx
 */
function tableCell(cell, ctx) {
  return inline(cell.children, ctx)
    .replace(/\n/g, '<br>')
    .replace(/\|/g, '\\|')
    .trim();
}

/**
 * @param {import('uniorg').OrgNode[] | undefined} nodes
 * @param {ReturnType<typeof createContext>} ctx
 * @param {{ preserveNewlines?: boolean }} [options]
 * @returns {string}
 */
function inline(nodes, ctx, options = {}) {
  return (nodes ?? []).map((node) => renderInline(node, ctx, options)).join('');
}

/**
 * @param {import('uniorg').OrgNode} node
 * @param {ReturnType<typeof createContext>} ctx
 * @param {{ preserveNewlines?: boolean }} options
 * @returns {string}
 */
function renderInline(node, ctx, options) {
  switch (node.type) {
    case 'text': {
      const text = String(node.value ?? '').replace(ORG_ESCAPE, '$1');
      const escaped = escapeText(text);
      if (options.preserveNewlines) {
        // Verse blocks keep their line breaks. Markdown hard breaks are two
        // trailing spaces, which also survive inside raw HTML contexts.
        return escaped.replace(/[ \t]*\n[ \t]*/g, '  \n');
      }
      return escaped.replace(/\s*\n\s*/g, ' ');
    }

    case 'bold':
      return `**${inline(node.children, ctx)}**`;

    case 'italic':
      return `*${inline(node.children, ctx)}*`;

    case 'underline':
      return `<u>${inline(node.children, ctx)}</u>`;

    case 'strike-through':
      return `~~${inline(node.children, ctx)}~~`;

    case 'code':
    case 'verbatim':
      return inlineCode(node.value);

    case 'superscript':
      return `<sup>${inline(node.children, ctx)}</sup>`;

    case 'subscript':
      return `<sub>${inline(node.children, ctx)}</sub>`;

    case 'link':
      return renderLink(node, ctx);

    case 'footnote-reference': {
      const label = String(node.label ?? 'note');
      return `[^${label}]`;
    }

    case 'timestamp':
      return escapeText(String(node.rawValue ?? '').replace(/^[<[]|[>\]]$/g, ''));

    case 'latex-fragment':
      return String(node.value ?? '');

    case 'line-break':
      return '<br>';

    case 'statistics-cookie':
      return escapeText(String(node.value ?? inline(node.children, ctx)));

    case 'target':
    case 'radio-target':
      return inline(node.children, ctx) || escapeText(String(node.value ?? ''));

    default:
      if (node.children?.length) return inline(node.children, ctx);
      if (typeof node.value === 'string') return escapeText(String(node.value));
      return '';
  }
}

/**
 * @param {import('uniorg').OrgNode} node
 * @param {ReturnType<typeof createContext>} ctx
 * @returns {string}
 */
function renderLink(node, ctx) {
  const raw = String(node.rawLink ?? node.path ?? '');
  const target = String(node.path ?? raw);
  const description = inline(node.children, ctx).trim();
  const plainDescription = plainText(node.children);

  // Custom repo links are translated to the directive understood by
  // remark-repo-card, e.g. [[repo:github/owner/repo][repo]]. Container
  // directives must start on their own line, so surround the card with blank
  // lines; it becomes a block-level card instead of staying in the sentence.
  const repoMatch = raw.match(/^repo:(github|codeberg)\/(.+)$/i);
  if (repoMatch) {
    const directive = `:::${repoMatch[1].toLowerCase()}{repo="${escapeAttribute(repoMatch[2])}"}\n:::`;
    return `\n\n${directive}\n\n`;
  }

  if (
    IMAGE_EXTENSION.test(target.split(/[?#]/)[0]) &&
    (node.linkType === 'file' ||
      (!description && (node.linkType === 'http' || node.linkType === 'https')))
  ) {
    const alt = plainDescription || path.basename(target);
    const src = node.linkType === 'file' ? target : raw || target;
    return `![${escapeText(alt)}](${markdownUrl(src)})`;
  }

  const href = resolveHref(node, ctx);
  if (!href) return description || escapeText(plainDescription || raw);

  const label = description || escapeText(plainDescription || href);
  return `[${label}](${markdownUrl(href)})`;
}

/**
 * @param {import('uniorg').OrgNode} node
 * @param {ReturnType<typeof createContext>} ctx
 */
function resolveHref(node, ctx) {
  const raw = String(node.rawLink ?? '');
  const target = String(node.path ?? raw);

  switch (node.linkType) {
    case 'https':
    case 'http':
    case 'ftp':
    case 'mailto':
      return raw || target;

    case 'file':
      return resolvePostLink(target, ctx);

    case 'id':
      return `#${target}`;

    case 'fuzzy':
      return '';

    default:
      if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) return raw;
      return target;
  }
}

/**
 * Turn links to other Org/Markdown files into post URLs. Image and asset
 * paths are left untouched so Astro can resolve them relative to the source.
 *
 * @param {string} href
 * @param {ReturnType<typeof createContext>} ctx
 */
function resolvePostLink(href, ctx) {
  if (!ctx.sourcePath || !ctx.basePath) return href;
  if (!POST_EXTENSION.test(href.split('#')[0])) return href;

  const [filePart, hash = ''] = href.split('#');
  const absolute = path.resolve(path.dirname(ctx.sourcePath), filePart);
  const relative = path.relative(ctx.basePath, absolute).split(path.sep).join('/');

  if (relative.startsWith('..')) return href;

  const id = relative.replace(POST_EXTENSION, '').replace(/\/index$/, '');
  return `${ctx.postUrlBase}/${id}/${hash ? `#${hash}` : ''}`;
}

/**
 * @param {unknown} value
 */
function inlineCode(value) {
  const content = String(value ?? '').replace(/\r?\n/g, ' ');
  if (!content) return '<code></code>';

  const fence = '`'.repeat(longestRun(content, '`') + 1);
  // CommonMark strips one surrounding space, so pad content that would be
  // ambiguous (leading/trailing backticks or spaces).
  const padding = /^[`\s]|[`\s]$/.test(content) ? ' ' : '';
  return `${fence}${padding}${content}${padding}${fence}`;
}

/**
 * @param {unknown} value
 * @param {string} language
 * @param {string} meta
 */
function fencedCode(value, language, meta) {
  const content = String(value ?? '').replace(/\r\n/g, '\n').replace(/\n$/, '');
  const fence = '`'.repeat(Math.max(3, longestRun(content, '`') + 1));
  const info = `${language}${meta}`.trim();
  return `${fence}${info}\n${content}\n${fence}`;
}

/**
 * @param {string} text
 */
function blockquote(text) {
  if (!text) return '';
  return text
    .split('\n')
    .map((line) => (line ? `> ${line}` : '>'))
    .join('\n');
}

/**
 * Escape text that could otherwise change the block structure at the start of
 * a paragraph, e.g. text beginning with "- item" or "# heading".
 *
 * @param {string} text
 */
function protectBlockStart(text) {
  return text
    .replace(/^(\s*)(#{1,6}\s|>\s|[-+*]\s|\d+[.)]\s|::)/, (_, whitespace, token) => `${whitespace}\\${token}`)
    .replace(/^(\s*)---/, '$1\\---');
}

/**
 * @param {string} value
 */
function escapeText(value) {
  return String(value).replace(ESCAPABLE_TEXT, '\\$1');
}

/**
 * @param {string} value
 */
function escapeAttribute(value) {
  return escapeHtml(value).replace(/"/g, '&quot;');
}

/**
 * @param {string} value
 */
function escapeHtml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * @param {string} url
 */
function markdownUrl(url) {
  return /[\s<>]/.test(url) ? `<${url.replace(/>/g, '%3E')}>` : url;
}

/**
 * @param {string} text
 * @param {string} character
 */
function longestRun(text, character) {
  let longest = 0;
  let current = 0;
  for (const char of text) {
    if (char === character) {
      current += 1;
      longest = Math.max(longest, current);
    } else {
      current = 0;
    }
  }
  return longest;
}

/**
 * @param {import('uniorg').OrgNode[] | undefined} nodes
 */
function plainText(nodes) {
  return (nodes ?? [])
    .map((node) => {
      if (node.type === 'text' || node.type === 'code' || node.type === 'verbatim') {
        return String(node.value ?? '');
      }
      if (node.children?.length) return plainText(node.children);
      return '';
    })
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * @param {import('uniorg').OrgNode} node
 * @param {string} key
 */
function affiliatedText(node, key) {
  const value = node.affiliated?.[key];
  if (!Array.isArray(value) || !value.length) return '';
  return plainText(value[0]);
}

function createContext(options) {
  return {
    sourcePath: options.sourcePath,
    basePath: options.basePath,
    postUrlBase: (options.postUrlBase ?? '/posts').replace(/\/$/, ''),
  };
}
