export interface RetroGame {
  id: string;
  title: string;
  platform: string;
  genre?: string;
  year?: string;
  pageUrl: string;
  embedUrl?: string;
  thumbnail?: string;
  fallbackImage: string;
  controlsHint?: string;
}

export type PlatformCategory =
  | 'popular'
  | 'arcade'
  | 'nes'
  | 'snes'
  | 'genesis'
  | 'gba'
  | 'gb'
  | 'gbc'
  | 'n64'
  | 'psx'
  | 'favorites';
