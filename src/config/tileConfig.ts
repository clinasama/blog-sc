// SPDX-License-Identifier: MPL-2.0
import type { TileConfig } from '@/types';

export const tileConfig: TileConfig[] = [
  { label: 'Blog', icon: 'fa7-solid:blog', href: '/posts/', size: 'large', color: 'var(--accent)' },
  { label: 'Archive', icon: 'fa7-solid:box-archive', href: '/archive/', size: 'wide', color: 'var(--accent-2)' },
  { label: 'Tags', icon: 'fa7-solid:tags', href: '/tags/', size: 'medium', color: 'var(--accent-5)' },
  { label: 'Categories', icon: 'fa7-solid:folder-tree', href: '/categories/', size: 'medium', color: 'var(--accent-4)' },
  { label: 'GitHub', icon: 'fa7-brands:github',  href: 'https://github.com/clinasama', size: 'wide', color: 'var(--accent-3)' },
  { label: 'RSS',    icon: 'fa7-solid:rss',      href: '/rss.xml', size: 'medium', color: 'var(--accent-4)' },
  { label: 'Mail',   icon: 'fa7-solid:envelope', href: 'mailto:clina@disroot.org', size: 'medium', color: 'var(--accent-5)' },
  { label: 'About', icon: 'fa7-solid:user', href: '/about/', size: 'medium', color: 'var(--accent-2)' },
  { label: '开往', icon: 'fa7-solid:train-subway', href: 'https://www.travellings.cn/go.html', size: 'medium', color: 'var(--accent-4)'},
  { label: 'Friends', icon: 'fa7-solid:users', href: '/friends/', size: 'wide', color: 'var(--accent-3)' },
];