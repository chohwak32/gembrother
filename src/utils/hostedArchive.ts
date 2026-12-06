import type { PlatformCategory, RetroGame } from '../types/game';
import { pickFallbackArt } from '../data/featuredGames';
import { cleanRomTitle, detectRomSystem } from './romDetector';
import { saveGameToIndexedDb } from './clientDatabase';

export interface HostedManifestEntry {
  id?: string;
  title?: string;
  fileName: string;
  romUrl?: string;
  platform?: string;
  category?: PlatformCategory;
  core?: string;
  genre?: string;
  year?: string;
  thumbnail?: string;
  controlsHint?: string;
  biosUrl?: string;
}

export async function loadSiteHostedManifestGames(): Promise<RetroGame[]> {
  try {
    const res = await fetch('/roms/manifest.json', { cache: 'no-cache' });
    if (!res.ok) return [];
    const data = await res.json();
    const list: HostedManifestEntry[] = Array.isArray(data?.games) ? data.games : [];

    return list
      .filter((entry) => Boolean(entry && (entry.fileName || entry.romUrl)))
      .map((entry, idx) => {
        const fileName = entry.fileName || entry.romUrl?.split('/').pop() || `game-${idx}.bin`;
        const detected = detectRomSystem(
          fileName,
          entry.core || 'auto',
          entry.category && entry.category !== 'favorites' ? entry.category : 'auto'
        );
        const id = entry.id || `site-hosted-${idx}-${fileName}`;
        const title = entry.title || cleanRomTitle(fileName) || fileName;
        const romUrl = entry.romUrl || `/roms/${encodeURIComponent(fileName)}`;

        return {
          id,
          title,
          platform: entry.platform || detected.platformLabel,
          category:
            entry.category && entry.category !== 'favorites'
              ? entry.category
              : detected.category,
          genre: entry.genre || '홈페이지 내장 ROM',
          year: entry.year,
          pageUrl: `site://${encodeURIComponent(fileName)}#${id}`,
          thumbnail: entry.thumbnail,
          fallbackImage: pickFallbackArt(
            entry.platform || detected.platformLabel,
            title
          ),
          controlsHint: entry.controlsHint || detected.controlsHint,
          localRom: {
            blobUrl: romUrl,
            core: entry.core || detected.core,
            fileName,
            fileSize: 0,
            biosUrl: entry.biosUrl,
            isPersistedInDb: true,
          },
        } satisfies RetroGame;
      });
  } catch {
    return [];
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('파일 인코딩 실패'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('파일 읽기 실패'));
    reader.readAsDataURL(blob);
  });
}

function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const binary = atob(parts[1] || '');
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export interface ExportedArchiveBundle {
  version: number;
  exportedAt: string;
  customThumbnails: Record<string, string>;
  games: Array<{
    id: string;
    title: string;
    platform: string;
    category: PlatformCategory;
    genre?: string;
    year?: string;
    pageUrl: string;
    thumbnail?: string;
    fallbackImage: string;
    controlsHint?: string;
    core: string;
    fileName: string;
    fileSize: number;
    romDataUrl: string;
    biosDataUrl?: string;
  }>;
}

export async function exportSavedGamesBundle(
  games: RetroGame[],
  customThumbnails: Record<string, string>
): Promise<void> {
  const exportedGames: ExportedArchiveBundle['games'] = [];

  for (const game of games) {
    if (!game.localRom?.blobUrl) continue;
    try {
      const romRes = await fetch(game.localRom.blobUrl);
      if (!romRes.ok) continue;
      const romBlob = await romRes.blob();
      const romDataUrl = await blobToBase64(romBlob);

      let biosDataUrl: string | undefined;
      if (game.localRom.biosUrl) {
        try {
          const biosRes = await fetch(game.localRom.biosUrl);
          if (biosRes.ok) {
            biosDataUrl = await blobToBase64(await biosRes.blob());
          }
        } catch {
          // Optional BIOS
        }
      }

      exportedGames.push({
        id: game.id,
        title: game.title,
        platform: game.platform,
        category: game.category || 'nes',
        genre: game.genre,
        year: game.year,
        pageUrl: game.pageUrl,
        thumbnail: customThumbnails[game.id] ?? game.thumbnail,
        fallbackImage: game.fallbackImage,
        controlsHint: game.controlsHint,
        core: game.localRom.core,
        fileName: game.localRom.fileName,
        fileSize: romBlob.size || game.localRom.fileSize,
        romDataUrl,
        biosDataUrl,
      });
    } catch {
      // Skip unreadable entry
    }
  }

  const bundle: ExportedArchiveBundle = {
    version: 1,
    exportedAt: new Date().toISOString(),
    customThumbnails,
    games: exportedGames,
  };

  const jsonBlob = new Blob([JSON.stringify(bundle)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(jsonBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `gembrother-rom-archive-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function importSavedGamesBundle(
  file: File
): Promise<{
  games: RetroGame[];
  customThumbnails: Record<string, string>;
}> {
  const text = await file.text();
  const parsed = JSON.parse(text) as Partial<ExportedArchiveBundle>;
  const rawGames = Array.isArray(parsed.games) ? parsed.games : [];
  const restoredGames: RetroGame[] = [];

  for (const item of rawGames) {
    if (!item.id || !item.title || !item.fileName || !item.romDataUrl) continue;
    const romBlob = dataUrlToBlob(item.romDataUrl);
    const biosBlob = item.biosDataUrl ? dataUrlToBlob(item.biosDataUrl) : undefined;

    const baseGame: RetroGame = {
      id: item.id,
      title: item.title,
      platform: item.platform || 'Retro',
      category: item.category || 'nes',
      genre: item.genre || 'DB 저장 ROM',
      year: item.year,
      pageUrl: item.pageUrl || `db://${item.id}`,
      thumbnail: item.thumbnail,
      fallbackImage: item.fallbackImage || pickFallbackArt(item.platform || 'Retro', item.title),
      controlsHint: item.controlsHint,
      createdAt: new Date().toISOString(),
      localRom: {
        blobUrl: '',
        core: item.core || 'nes',
        fileName: item.fileName,
        fileSize: romBlob.size || item.fileSize || 0,
        isPersistedInDb: true,
      },
    };

    const persisted = await saveGameToIndexedDb({
      game: baseGame,
      romBlob,
      biosBlob,
    });
    restoredGames.push(persisted);
  }

  return {
    games: restoredGames,
    customThumbnails:
      parsed.customThumbnails && typeof parsed.customThumbnails === 'object'
        ? parsed.customThumbnails
        : {},
  };
}
