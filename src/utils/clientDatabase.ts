import type { PlatformCategory, RetroGame } from '../types/game';

const DB_NAME = 'retrodeck_arcade_db_v1';
const DB_VERSION = 1;
const STORE_GAMES = 'games';
const STORE_BLOBS = 'blobs';
const STORE_THUMBNAILS = 'thumbnails';

export interface IndexedDbGameRecord {
  id: string;
  title: string;
  platform: string;
  category: PlatformCategory;
  genre?: string;
  year?: string;
  pageUrl: string;
  embedUrl?: string;
  thumbnail?: string;
  fallbackImage: string;
  controlsHint?: string;
  createdAt: string;
  localRom?: {
    core: string;
    fileName: string;
    fileSize: number;
    hasRomBlob: boolean;
    hasBiosBlob: boolean;
    serverRomUrl?: string;
    serverBiosUrl?: string;
  };
}

function openArcadeDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('이 브라우저는 IndexedDB를 지원하지 않습니다.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_GAMES)) {
        db.createObjectStore(STORE_GAMES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS);
      }
      if (!db.objectStoreNames.contains(STORE_THUMBNAILS)) {
        db.createObjectStore(STORE_THUMBNAILS);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error('브라우저 데이터베이스 열기 실패'));
  });
}

export async function saveGameToIndexedDb(params: {
  game: RetroGame;
  romBlob?: Blob;
  biosBlob?: Blob;
  serverRomUrl?: string;
  serverBiosUrl?: string;
}): Promise<RetroGame> {
  const db = await openArcadeDb();
  const { game, romBlob, biosBlob, serverRomUrl, serverBiosUrl } = params;

  const record: IndexedDbGameRecord = {
    id: game.id,
    title: game.title,
    platform: game.platform,
    category: game.category || 'nes',
    genre: game.genre || 'DB 저장 ROM',
    year: game.year,
    pageUrl: game.pageUrl,
    embedUrl: game.embedUrl,
    thumbnail: game.thumbnail,
    fallbackImage: game.fallbackImage,
    controlsHint: game.controlsHint,
    createdAt: game.createdAt || new Date().toISOString(),
    localRom: game.localRom
      ? {
          core: game.localRom.core,
          fileName: game.localRom.fileName,
          fileSize: game.localRom.fileSize,
          hasRomBlob: Boolean(romBlob),
          hasBiosBlob: Boolean(biosBlob),
          serverRomUrl,
          serverBiosUrl,
        }
      : undefined,
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_GAMES, STORE_BLOBS], 'readwrite');
    tx.objectStore(STORE_GAMES).put(record);
    const blobStore = tx.objectStore(STORE_BLOBS);
    if (romBlob) {
      blobStore.put(romBlob, `rom:${game.id}`);
    }
    if (biosBlob) {
      blobStore.put(biosBlob, `bios:${game.id}`);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IndexedDB 저장 트랜잭션 실패'));
  });

  db.close();

  const playableRomUrl = romBlob
    ? URL.createObjectURL(romBlob)
    : serverRomUrl || game.localRom?.blobUrl || '';
  const playableBiosUrl = biosBlob
    ? URL.createObjectURL(biosBlob)
    : serverBiosUrl || game.localRom?.biosUrl;

  return {
    ...game,
    createdAt: record.createdAt,
    localRom: game.localRom
      ? {
          ...game.localRom,
          blobUrl: playableRomUrl,
          biosUrl: playableBiosUrl,
          isPersistedInDb: true,
        }
      : undefined,
  };
}

export async function loadAllGamesFromIndexedDb(): Promise<{
  games: RetroGame[];
  customThumbnails: Record<string, string>;
}> {
  const db = await openArcadeDb();

  const records = await new Promise<IndexedDbGameRecord[]>((resolve, reject) => {
    const tx = db.transaction(STORE_GAMES, 'readonly');
    const req = tx.objectStore(STORE_GAMES).getAll();
    req.onsuccess = () => resolve((req.result as IndexedDbGameRecord[]) || []);
    req.onerror = () => reject(req.error || new Error('게임 목록 로드 실패'));
  });

  const customThumbnails: Record<string, string> = {};
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_THUMBNAILS, 'readonly');
    const store = tx.objectStore(STORE_THUMBNAILS);
    const cursorReq = store.openCursor();
    cursorReq.onsuccess = () => {
      const cursor = cursorReq.result;
      if (cursor) {
        if (typeof cursor.key === 'string' && typeof cursor.value === 'string') {
          customThumbnails[cursor.key] = cursor.value;
        }
        cursor.continue();
      } else {
        resolve();
      }
    };
    cursorReq.onerror = () => resolve();
  });

  const hydratedGames: RetroGame[] = [];

  for (const rec of records) {
    let romUrl = rec.localRom?.serverRomUrl || '';
    let biosUrl = rec.localRom?.serverBiosUrl;

    if (rec.localRom?.hasRomBlob) {
      const romBlob = await new Promise<Blob | undefined>((resolve) => {
        const tx = db.transaction(STORE_BLOBS, 'readonly');
        const req = tx.objectStore(STORE_BLOBS).get(`rom:${rec.id}`);
        req.onsuccess = () => resolve(req.result as Blob | undefined);
        req.onerror = () => resolve(undefined);
      });
      if (romBlob) {
        romUrl = URL.createObjectURL(romBlob);
      }
    }

    if (rec.localRom?.hasBiosBlob) {
      const biosBlob = await new Promise<Blob | undefined>((resolve) => {
        const tx = db.transaction(STORE_BLOBS, 'readonly');
        const req = tx.objectStore(STORE_BLOBS).get(`bios:${rec.id}`);
        req.onsuccess = () => resolve(req.result as Blob | undefined);
        req.onerror = () => resolve(undefined);
      });
      if (biosBlob) {
        biosUrl = URL.createObjectURL(biosBlob);
      }
    }

    hydratedGames.push({
      id: rec.id,
      title: rec.title,
      platform: rec.platform,
      category: rec.category,
      genre: rec.genre,
      year: rec.year,
      pageUrl: rec.pageUrl,
      embedUrl: rec.embedUrl,
      thumbnail: customThumbnails[rec.id] ?? rec.thumbnail,
      fallbackImage: rec.fallbackImage,
      controlsHint: rec.controlsHint,
      createdAt: rec.createdAt,
      localRom: rec.localRom
        ? {
            blobUrl: romUrl,
            core: rec.localRom.core,
            fileName: rec.localRom.fileName,
            fileSize: rec.localRom.fileSize,
            biosUrl,
            isPersistedInDb: true,
          }
        : undefined,
    });
  }

  db.close();

  hydratedGames.sort((a, b) =>
    (b.createdAt || '').localeCompare(a.createdAt || '')
  );

  return { games: hydratedGames, customThumbnails };
}

export async function updateThumbnailInIndexedDb(
  gameId: string,
  newThumbnail?: string
): Promise<void> {
  const db = await openArcadeDb();

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_GAMES, STORE_THUMBNAILS], 'readwrite');
    const thumbStore = tx.objectStore(STORE_THUMBNAILS);
    if (newThumbnail && newThumbnail.trim()) {
      thumbStore.put(newThumbnail.trim(), gameId);
    } else {
      thumbStore.delete(gameId);
    }

    const gameStore = tx.objectStore(STORE_GAMES);
    const getReq = gameStore.get(gameId);
    getReq.onsuccess = () => {
      const existing = getReq.result as IndexedDbGameRecord | undefined;
      if (existing) {
        existing.thumbnail = newThumbnail && newThumbnail.trim() ? newThumbnail.trim() : undefined;
        gameStore.put(existing);
      }
    };

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('스크린샷 DB 업데이트 실패'));
  });

  db.close();
}

export async function removeGameFromIndexedDb(gameId: string): Promise<void> {
  const db = await openArcadeDb();

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_GAMES, STORE_BLOBS, STORE_THUMBNAILS], 'readwrite');
    tx.objectStore(STORE_GAMES).delete(gameId);
    tx.objectStore(STORE_BLOBS).delete(`rom:${gameId}`);
    tx.objectStore(STORE_BLOBS).delete(`bios:${gameId}`);
    tx.objectStore(STORE_THUMBNAILS).delete(gameId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IndexedDB 삭제 실패'));
  });

  db.close();
}
