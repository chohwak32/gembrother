import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '..', 'data');
const ROMS_DIR = path.join(DATA_DIR, 'roms');
const SCREENSHOTS_DIR = path.join(DATA_DIR, 'screenshots');
const DB_FILE_PATH = path.join(DATA_DIR, 'games-db.json');

export interface StoredGameRecord {
  id: string;
  title: string;
  platform: string;
  category: string;
  genre?: string;
  year?: string;
  pageUrl: string;
  embedUrl?: string;
  thumbnail?: string;
  fallbackImage: string;
  controlsHint?: string;
  createdAt: string;
  updatedAt: string;
  localRom?: {
    romUrl: string;
    core: string;
    fileName: string;
    fileSize: number;
    biosUrl?: string;
  };
}

interface DatabaseSchema {
  version: number;
  updatedAt: string;
  games: StoredGameRecord[];
  customThumbnails: Record<string, string>;
}

function ensureStorageDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(ROMS_DIR, { recursive: true });
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

function readDb(): DatabaseSchema {
  ensureStorageDirs();
  if (!fs.existsSync(DB_FILE_PATH)) {
    const initial: DatabaseSchema = {
      version: 1,
      updatedAt: new Date().toISOString(),
      games: [],
      customThumbnails: {},
    };
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }

  try {
    const raw = fs.readFileSync(DB_FILE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      version: parsed.version || 1,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      games: Array.isArray(parsed.games) ? parsed.games : [],
      customThumbnails:
        parsed.customThumbnails && typeof parsed.customThumbnails === 'object'
          ? parsed.customThumbnails
          : {},
    };
  } catch {
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      games: [],
      customThumbnails: {},
    };
  }
}

function writeDb(db: DatabaseSchema) {
  ensureStorageDirs();
  db.updatedAt = new Date().toISOString();
  const tmpPath = `${DB_FILE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_FILE_PATH);
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'file.bin';
}

export function getDatabaseSnapshot(): DatabaseSchema {
  return readDb();
}

export function saveUploadedGameToDb(params: {
  id: string;
  title: string;
  platform: string;
  category: string;
  genre?: string;
  year?: string;
  pageUrl: string;
  fallbackImage: string;
  controlsHint?: string;
  core: string;
  fileName: string;
  fileSize: number;
  romBase64?: string;
  romBuffer?: Buffer;
  biosBase64?: string;
  biosFileName?: string;
  thumbnailDataUrl?: string;
}): StoredGameRecord {
  ensureStorageDirs();
  const db = readDb();

  const safeId = sanitizeFileName(params.id);
  const safeRomName = `${safeId}_${sanitizeFileName(params.fileName)}`;
  const romDiskPath = path.join(ROMS_DIR, safeRomName);

  const romBuffer = params.romBuffer
    ? params.romBuffer
    : Buffer.from((params.romBase64 || '').replace(/^data:[^;]+;base64,/, ''), 'base64');
  fs.writeFileSync(romDiskPath, romBuffer);

  let biosUrl: string | undefined;
  if (params.biosBase64 && params.biosFileName) {
    const safeBiosName = `${safeId}_bios_${sanitizeFileName(params.biosFileName)}`;
    const biosDiskPath = path.join(ROMS_DIR, safeBiosName);
    const cleanBiosBase64 = params.biosBase64.replace(/^data:[^;]+;base64,/, '');
    fs.writeFileSync(biosDiskPath, Buffer.from(cleanBiosBase64, 'base64'));
    biosUrl = `/roms/${encodeURIComponent(safeBiosName)}`;
  }

  let thumbnailUrl: string | undefined;
  if (params.thumbnailDataUrl) {
    thumbnailUrl = saveDataUrlScreenshot(safeId, params.thumbnailDataUrl);
  }

  const now = new Date().toISOString();
  const record: StoredGameRecord = {
    id: params.id,
    title: params.title,
    platform: params.platform,
    category: params.category,
    genre: params.genre || 'DB 저장 ROM',
    year: params.year,
    pageUrl: params.pageUrl,
    thumbnail: thumbnailUrl,
    fallbackImage: params.fallbackImage,
    controlsHint: params.controlsHint,
    createdAt: now,
    updatedAt: now,
    localRom: {
      romUrl: `/roms/${encodeURIComponent(safeRomName)}`,
      core: params.core,
      fileName: params.fileName,
      fileSize: romBuffer.length || params.fileSize,
      biosUrl,
    },
  };

  db.games = [record, ...db.games.filter((g) => g.id !== record.id)];
  if (thumbnailUrl) {
    db.customThumbnails[record.id] = thumbnailUrl;
  }
  writeDb(db);
  return record;
}

function saveDataUrlScreenshot(gameId: string, dataUrl: string): string {
  ensureStorageDirs();
  const match = dataUrl.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!match) {
    return dataUrl;
  }
  const extRaw = match[1].toLowerCase();
  const ext = extRaw === 'jpeg' ? 'jpg' : extRaw.replace(/[^a-z0-9]/g, '') || 'png';
  const safeFile = `${sanitizeFileName(gameId)}_${Date.now()}.${ext}`;
  const diskPath = path.join(SCREENSHOTS_DIR, safeFile);
  fs.writeFileSync(diskPath, Buffer.from(match[2], 'base64'));
  return `/screenshots/${encodeURIComponent(safeFile)}`;
}

export function updateGameThumbnailInDb(
  gameId: string,
  newThumbnail?: string
): { thumbnail?: string; customThumbnails: Record<string, string> } {
  const db = readDb();

  let resolvedUrl: string | undefined;
  if (newThumbnail && newThumbnail.trim()) {
    const trimmed = newThumbnail.trim();
    resolvedUrl = trimmed.startsWith('data:image/')
      ? saveDataUrlScreenshot(gameId, trimmed)
      : trimmed;
    db.customThumbnails[gameId] = resolvedUrl;
  } else {
    delete db.customThumbnails[gameId];
  }

  db.games = db.games.map((g) =>
    g.id === gameId
      ? {
          ...g,
          thumbnail: resolvedUrl,
          updatedAt: new Date().toISOString(),
        }
      : g
  );

  writeDb(db);
  return {
    thumbnail: resolvedUrl,
    customThumbnails: db.customThumbnails,
  };
}

export function removeGameFromDb(gameId: string): boolean {
  const db = readDb();
  const target = db.games.find((g) => g.id === gameId);
  if (!target) return false;

  if (target.localRom?.romUrl) {
    const fileName = decodeURIComponent(target.localRom.romUrl.split('/').pop() || '');
    const filePath = path.join(ROMS_DIR, fileName);
    if (fileName && fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  if (target.localRom?.biosUrl) {
    const biosName = decodeURIComponent(target.localRom.biosUrl.split('/').pop() || '');
    const biosPath = path.join(ROMS_DIR, biosName);
    if (biosName && fs.existsSync(biosPath)) {
      try {
        fs.unlinkSync(biosPath);
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  db.games = db.games.filter((g) => g.id !== gameId);
  delete db.customThumbnails[gameId];
  writeDb(db);
  return true;
}

export function resolveDbStoredFilePath(
  bucket: 'roms' | 'screenshots',
  fileName: string
): string | null {
  ensureStorageDirs();
  const baseFolder = bucket === 'roms' ? ROMS_DIR : SCREENSHOTS_DIR;
  const safeBase = path.basename(fileName);
  const resolved = path.join(baseFolder, safeBase);
  if (!resolved.startsWith(baseFolder) || !fs.existsSync(resolved)) {
    return null;
  }
  return resolved;
}
