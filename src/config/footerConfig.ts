// SPDX-License-Identifier: MPL-2.0
import type { FooterConfig } from '@/types';

export const footerConfig: FooterConfig = {
  /**
   * First year of the copyright range. Leave undefined (or equal to the
   * current year) to show a single year. Example: 2024 → © 2024–2026.
   */
  since: 2025,

  /**
   * Trusted HTML rendered above the copyright row, e.g. an ICP filing or a
   * badge. It is inserted with `set:html`, so only put markup you control.
   *
   * Example:
   * customHtml: '<a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">粤ICP备00000000号</a>',
   */
  customHtml: '<a href="https://icp.gov.moe/?keyword=20255517/" target="_blank" rel="noopener noreferrer">萌ICP备20255517号</a>',
};
