// SPDX-License-Identifier: MPL-2.0
import { toString } from 'mdast-util-to-string';
import type { Root } from 'mdast';
import type { VFile } from 'vfile';

const CJK_PATTERN = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

export function remarkReadingTime() {
  return (tree: Root, file: VFile) => {
    const text = toString(tree);
    const cjkCount = (text.match(CJK_PATTERN) ?? []).length;
    const latinWords = text
      .replace(CJK_PATTERN, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;

    // ~300 Chinese characters or ~200 English words per minute.
    const minutes = Math.max(1, Math.ceil(cjkCount / 300 + latinWords / 200));

    const data = file.data as typeof file.data & {
      astro?: { frontmatter?: Record<string, unknown> };
    };
    data.astro ??= {};
    data.astro.frontmatter = {
      ...data.astro.frontmatter,
      readingTime: `${minutes} min`,
    };
  };
}
