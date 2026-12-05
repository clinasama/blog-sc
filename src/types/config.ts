// SPDX-License-Identifier: MPL-2.0
export type TileSize = 'medium' | 'wide' | 'large';

export interface TileConfig {
  label: string;
  icon: string;
  href: string;
  size?: TileSize;
  color?: string;
}

export interface SiteConfig {
  title: string;
  description: string;
  domain: string;
  author: string;
  email: string;
  github: string;
  /** IANA timezone used for dates that include a time. */
  timezone?: string;
  themeColor: {
    hue: number;
    fixed: boolean;
  };
  license: {
    enabled: boolean;
    defaultName: string;
    defaultUrl: string;
  };
}