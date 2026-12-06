import type { PlatformCategory } from '../types/game';

export interface DetectedRomSystem {
  core: string;
  category: PlatformCategory;
  platformLabel: string;
  controlsHint: string;
  needsBios?: boolean;
}

const EXT_MAP: Record<string, DetectedRomSystem> = {
  // NES / Famicom
  nes: {
    core: 'nes',
    category: 'nes',
    platformLabel: 'NES / Famicom',
    controlsHint: '방향키 이동 · Z(B) / X(A) 버튼 · Shift Select · Enter Start',
  },
  fds: {
    core: 'nes',
    category: 'nes',
    platformLabel: 'Famicom Disk System',
    controlsHint: '방향키 이동 · Z(B) / X(A) 버튼 · Shift Select · Enter Start',
  },
  unf: {
    core: 'nes',
    category: 'nes',
    platformLabel: 'NES (UNIF)',
    controlsHint: '방향키 이동 · Z(B) / X(A) 버튼 · Shift Select · Enter Start',
  },
  unif: {
    core: 'nes',
    category: 'nes',
    platformLabel: 'NES (UNIF)',
    controlsHint: '방향키 이동 · Z(B) / X(A) 버튼 · Shift Select · Enter Start',
  },

  // SNES / Super Famicom
  snes: {
    core: 'snes',
    category: 'snes',
    platformLabel: 'SNES / Super Famicom',
    controlsHint: '방향키 이동 · Z/X/A/S(B/A/Y/X) · Q/W(L/R) · Enter Start',
  },
  smc: {
    core: 'snes',
    category: 'snes',
    platformLabel: 'SNES / Super Famicom',
    controlsHint: '방향키 이동 · Z/X/A/S(B/A/Y/X) · Q/W(L/R) · Enter Start',
  },
  sfc: {
    core: 'snes',
    category: 'snes',
    platformLabel: 'SNES / Super Famicom',
    controlsHint: '방향키 이동 · Z/X/A/S(B/A/Y/X) · Q/W(L/R) · Enter Start',
  },
  fig: {
    core: 'snes',
    category: 'snes',
    platformLabel: 'SNES',
    controlsHint: '방향키 이동 · Z/X/A/S · Enter Start',
  },
  swc: {
    core: 'snes',
    category: 'snes',
    platformLabel: 'SNES',
    controlsHint: '방향키 이동 · Z/X/A/S · Enter Start',
  },

  // Sega Mega Drive / Genesis / Master System / Game Gear
  md: {
    core: 'segaMD',
    category: 'genesis',
    platformLabel: 'Mega Drive / Genesis',
    controlsHint: '방향키 이동 · Z(A) / X(B) / C(C) · Enter Start',
  },
  gen: {
    core: 'segaMD',
    category: 'genesis',
    platformLabel: 'Mega Drive / Genesis',
    controlsHint: '방향키 이동 · Z(A) / X(B) / C(C) · Enter Start',
  },
  smd: {
    core: 'segaMD',
    category: 'genesis',
    platformLabel: 'Mega Drive / Genesis',
    controlsHint: '방향키 이동 · Z(A) / X(B) / C(C) · Enter Start',
  },
  sms: {
    core: 'segaMS',
    category: 'genesis',
    platformLabel: 'Sega Master System',
    controlsHint: '방향키 이동 · Z/X 버튼 · Enter Start',
  },
  gg: {
    core: 'segaGG',
    category: 'genesis',
    platformLabel: 'Sega Game Gear',
    controlsHint: '방향키 이동 · Z/X 버튼 · Enter Start',
  },
  '32x': {
    core: 'sega32x',
    category: 'genesis',
    platformLabel: 'Sega 32X',
    controlsHint: '방향키 이동 · Z/X/C 버튼 · Enter Start',
  },

  // PC Engine / TurboGrafx-16
  pce: {
    core: 'pce',
    category: 'arcade',
    platformLabel: 'PC Engine / TurboGrafx-16',
    controlsHint: '방향키 이동 · Z(II) / X(I) 버튼 · Shift Select · Enter Run',
  },
  sgx: {
    core: 'pce',
    category: 'arcade',
    platformLabel: 'PC Engine SuperGrafx',
    controlsHint: '방향키 이동 · Z(II) / X(I) 버튼 · Shift Select · Enter Run',
  },

  // PlayStation 1
  ps1: {
    core: 'psx',
    category: 'psx',
    platformLabel: 'PlayStation 1',
    controlsHint: '방향키 이동 · Z/X/A/S(×/○/□/△) · Q/W(L1/R1) · Enter Start',
    needsBios: true,
  },
  psx: {
    core: 'psx',
    category: 'psx',
    platformLabel: 'PlayStation 1',
    controlsHint: '방향키 이동 · Z/X/A/S(×/○/□/△) · Q/W(L1/R1) · Enter Start',
    needsBios: true,
  },
  iso: {
    core: 'psx',
    category: 'psx',
    platformLabel: 'PlayStation 1 (ISO)',
    controlsHint: '방향키 이동 · Z/X/A/S(×/○/□/△) · Q/W(L1/R1) · Enter Start',
    needsBios: true,
  },
  bin: {
    core: 'psx',
    category: 'psx',
    platformLabel: 'PlayStation 1 (BIN)',
    controlsHint: '방향키 이동 · Z/X/A/S(×/○/□/△) · Q/W(L1/R1) · Enter Start',
    needsBios: true,
  },
  cue: {
    core: 'psx',
    category: 'psx',
    platformLabel: 'PlayStation 1 (CUE)',
    controlsHint: '방향키 이동 · Z/X/A/S(×/○/□/△) · Q/W(L1/R1) · Enter Start',
    needsBios: true,
  },
  pbp: {
    core: 'psx',
    category: 'psx',
    platformLabel: 'PlayStation 1 (PBP)',
    controlsHint: '방향키 이동 · Z/X/A/S(×/○/□/△) · Q/W(L1/R1) · Enter Start',
    needsBios: true,
  },
  chd: {
    core: 'psx',
    category: 'psx',
    platformLabel: 'PlayStation 1 (CHD)',
    controlsHint: '방향키 이동 · Z/X/A/S(×/○/□/△) · Q/W(L1/R1) · Enter Start',
    needsBios: true,
  },

  // Game Boy / Color / Advance
  gb: {
    core: 'gb',
    category: 'gb',
    platformLabel: 'Game Boy',
    controlsHint: '방향키 이동 · Z(B) / X(A) 버튼 · Shift Select · Enter Start',
  },
  gbc: {
    core: 'gbc',
    category: 'gbc',
    platformLabel: 'Game Boy Color',
    controlsHint: '방향키 이동 · Z(B) / X(A) 버튼 · Shift Select · Enter Start',
  },
  gba: {
    core: 'gba',
    category: 'gba',
    platformLabel: 'Game Boy Advance',
    controlsHint: '방향키 이동 · Z(B) / X(A) · Q/W(L/R) · Enter Start',
  },

  // Nintendo 64 / NDS
  n64: {
    core: 'n64',
    category: 'n64',
    platformLabel: 'Nintendo 64',
    controlsHint: '방향키 아날로그 · Z/X(B/A) · Enter Start',
  },
  z64: {
    core: 'n64',
    category: 'n64',
    platformLabel: 'Nintendo 64',
    controlsHint: '방향키 아날로그 · Z/X(B/A) · Enter Start',
  },
  v64: {
    core: 'n64',
    category: 'n64',
    platformLabel: 'Nintendo 64',
    controlsHint: '방향키 아날로그 · Z/X(B/A) · Enter Start',
  },
  nds: {
    core: 'nds',
    category: 'gba',
    platformLabel: 'Nintendo DS',
    controlsHint: '방향키 이동 · Z/X/A/S 버튼 · 마우스 터치 지원 · Enter Start',
  },

  // Arcade / NeoGeo (ZIP)
  zip: {
    core: 'arcade',
    category: 'arcade',
    platformLabel: 'Arcade / NeoGeo (ZIP)',
    controlsHint: '방향키 이동 · Z/X/A/S 액션 · Shift 코인 투입 · Enter 시작',
  },
};

export const CATEGORY_LABELS: Record<Exclude<PlatformCategory, 'favorites'>, string> = {
  popular: '인기/홈',
  arcade: 'Arcade',
  nes: 'NES',
  snes: 'SNES',
  genesis: 'Genesis',
  gba: 'GBA',
  gb: 'GB',
  gbc: 'GBC',
  n64: 'N64',
  psx: 'PlayStation',
};

export const SUPPORTED_EXTENSIONS = Object.keys(EXT_MAP);

export const ACCEPT_ATTRIBUTE = SUPPORTED_EXTENSIONS.map((ext) => `.${ext}`).join(',');

export function detectRomSystem(
  fileName: string,
  overrideCore?: string,
  overrideCategory?: Exclude<PlatformCategory, 'favorites'> | 'auto'
): DetectedRomSystem {
  let base: DetectedRomSystem | undefined;

  if (overrideCore && overrideCore !== 'auto') {
    base = Object.values(EXT_MAP).find((item) => item.core === overrideCore);
  }

  if (!base) {
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    base = EXT_MAP[ext];
  }

  if (!base) {
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    base = {
      core: 'nes',
      category: 'nes',
      platformLabel: ext ? ext.toUpperCase() : 'Retro ROM',
      controlsHint: '방향키 이동 · Z/X 액션 · Shift Select/코인 · Enter Start',
    };
  }

  if (overrideCategory && overrideCategory !== 'auto') {
    return {
      ...base,
      category: overrideCategory,
    };
  }

  return base;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function cleanRomTitle(fileName: string): string {
  return fileName
    .replace(/\.[^/.]+$/, '')
    .replace(/[_]+/g, ' ')
    .trim();
}
