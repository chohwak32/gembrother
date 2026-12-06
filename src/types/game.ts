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

export interface LocalRomConfig {
  blobUrl: string;
  core: string;
  fileName: string;
  fileSize: number;
  biosUrl?: string;
  isPersistedInDb?: boolean;
}

export interface RetroGame {
  id: string;
  title: string;
  platform: string;
  category?: PlatformCategory;
  genre?: string;
  year?: string;
  pageUrl: string;
  embedUrl?: string;
  thumbnail?: string;
  fallbackImage: string;
  controlsHint?: string;
  createdAt?: string;
  localRom?: LocalRomConfig;
}
