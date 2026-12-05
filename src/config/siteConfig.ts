// SPDX-License-Identifier: MPL-2.0
import type { SiteConfig } from '@/types';

export const siteConfig: SiteConfig = {
  title: 'Clina 的笔记本',
  description: 'ClinaSaMa 的个人站点，使用 Mosaic 主题。',
  domain: 'https://clina.top',
  author: 'clina',
  email: 'clina@disroot.org',
  github: 'https://github.com/clinasama',
  timezone: 'Asia/Shanghai',
  themeColor: {
    hue: 300,
    fixed: false,
  },
  license: {
    enabled: true,
    defaultName: 'CC BY-NC-SA 4.0',
    defaultUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
  },
};