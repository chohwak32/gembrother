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
  /** 로컬 업로드 ROM 데이터 (Blob URL 및 에뮬레이터 코어 타입) */
  localRom?: {
    blobUrl: string;
    core: string;
    fileName: string;
    fileSize: number;
    biosUrl?: string;
  };
}
