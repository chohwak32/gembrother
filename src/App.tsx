import { useEffect, useState } from 'react';
import { TopBar } from './components/TopBar';
import { CentralPlayer } from './components/CentralPlayer';
import { RomUploaderBar } from './components/RomUploaderBar';
import { CartridgeCatalog, type CatalogTab } from './components/CartridgeCatalog';
import { ControlsGuide } from './components/ControlsGuide';
import { FEATURED_GAMES } from './data/featuredGames';
import type { PlatformCategory, RetroGame } from './types/game';
import {
  loadAllGamesFromIndexedDb,
  removeGameFromIndexedDb,
  updateThumbnailInIndexedDb,
} from './utils/clientDatabase';
import { loadSiteHostedManifestGames } from './utils/hostedArchive';

const FAVORITES_STORAGE_KEY = 'retrodeck_favorites_v1';
const CUSTOM_SCREENSHOTS_STORAGE_KEY = 'retrodeck_custom_screenshots_v1';

interface ServerDbGameRecord {
  id: string;
  title: string;
  platform: string;
  category: string;
  genre?: string;
  year?: string;
  pageUrl: string;
  thumbnail?: string;
  fallbackImage: string;
  controlsHint?: string;
  createdAt?: string;
  localRom?: {
    romUrl: string;
    core: string;
    fileName: string;
    fileSize: number;
    biosUrl?: string;
  };
}

function mapServerRecordToRetroGame(
  record: ServerDbGameRecord,
  customThumbnails: Record<string, string>
): RetroGame {
  const thumb = customThumbnails[record.id] ?? record.thumbnail;
  return {
    id: record.id,
    title: record.title,
    platform: record.platform,
    category: (record.category as PlatformCategory) || 'nes',
    genre: record.genre || 'DB 저장 ROM',
    year: record.year,
    pageUrl: record.pageUrl,
    thumbnail: thumb,
    fallbackImage: record.fallbackImage,
    controlsHint: record.controlsHint,
    createdAt: record.createdAt,
    localRom: record.localRom
      ? {
          blobUrl: record.localRom.romUrl,
          core: record.localRom.core,
          fileName: record.localRom.fileName,
          fileSize: record.localRom.fileSize,
          biosUrl: record.localRom.biosUrl,
          isPersistedInDb: true,
        }
      : undefined,
  };
}

export default function App() {
  const [customThumbnails, setCustomThumbnails] = useState<Record<string, string>>(
    () => {
      try {
        const raw = localStorage.getItem(CUSTOM_SCREENSHOTS_STORAGE_KEY);
        return raw ? (JSON.parse(raw) as Record<string, string>) : {};
      } catch {
        return {};
      }
    }
  );

  const applyThumbnailToGame = (
    game: RetroGame,
    overrides: Record<string, string>
  ): RetroGame => {
    const override = overrides[game.id];
    if (!override) return game;
    return {
      ...game,
      thumbnail: override,
    };
  };

  const [activeGame, setActiveGame] = useState<RetroGame>(() =>
    applyThumbnailToGame(FEATURED_GAMES[0], customThumbnails)
  );
  const [uploadedGames, setUploadedGames] = useState<RetroGame[]>([]);
  const [isDbLoading, setIsDbLoading] = useState<boolean>(true);
  const [preferredCatalogTab, setPreferredCatalogTab] = useState<CatalogTab | undefined>(
    undefined
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isResolving, setIsResolving] = useState<boolean>(false);
  const [resolveError, setResolveError] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<RetroGame[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as RetroGame[]) : [];
    } catch {
      return [];
    }
  });

  // Load persisted games & screenshots from IndexedDB + backend DB on mount
  useEffect(() => {
    let cancelled = false;
    setIsDbLoading(true);

    const hydrateDatabases = async () => {
      let idbGames: RetroGame[] = [];
      let idbThumbs: Record<string, string> = {};

      try {
        const idbData = await loadAllGamesFromIndexedDb();
        idbGames = idbData.games;
        idbThumbs = idbData.customThumbnails;
      } catch {
        // IndexedDB may be unavailable in restricted contexts
      }

      let siteManifestGames: RetroGame[] = [];
      try {
        siteManifestGames = await loadSiteHostedManifestGames();
      } catch {
        // Ignore if manifest is empty
      }

      let serverGames: RetroGame[] = [];
      let serverThumbs: Record<string, string> = {};

      try {
        const res = await fetch('/api/db/games');
        if (res.ok) {
          const data = await res.json();
          if (data.customThumbnails && typeof data.customThumbnails === 'object') {
            serverThumbs = data.customThumbnails;
          }
          const records: ServerDbGameRecord[] = Array.isArray(data.games)
            ? data.games
            : [];
          serverGames = records.map((rec) =>
            mapServerRecordToRetroGame(rec, serverThumbs)
          );
        }
      } catch {
        // Server API may be offline in static preview; IndexedDB still holds user games
      }

      if (cancelled) return;

      const mergedThumbs: Record<string, string> = {
        ...serverThumbs,
        ...idbThumbs,
      };

      setCustomThumbnails((prev) => {
        const combined = { ...prev, ...mergedThumbs };
        try {
          localStorage.setItem(
            CUSTOM_SCREENSHOTS_STORAGE_KEY,
            JSON.stringify(combined)
          );
        } catch {
          // Ignore storage quota errors
        }
        return combined;
      });

      // Merge site-hosted manifest games, server DB games, and IndexedDB games
      const gameMap = new Map<string, RetroGame>();
      for (const mg of siteManifestGames) {
        gameMap.set(mg.id, applyThumbnailToGame(mg, mergedThumbs));
      }
      for (const sg of serverGames) {
        gameMap.set(sg.id, applyThumbnailToGame(sg, mergedThumbs));
      }
      for (const ig of idbGames) {
        const existing = gameMap.get(ig.id);
        const resolvedRomUrl =
          ig.localRom?.blobUrl || existing?.localRom?.blobUrl || '';
        gameMap.set(
          ig.id,
          applyThumbnailToGame(
            {
              ...existing,
              ...ig,
              localRom: ig.localRom
                ? {
                    ...ig.localRom,
                    blobUrl: resolvedRomUrl,
                  }
                : existing?.localRom,
            },
            mergedThumbs
          )
        );
      }

      const mergedGamesList = Array.from(gameMap.values()).sort((a, b) =>
        (b.createdAt || '').localeCompare(a.createdAt || '')
      );

      setUploadedGames(mergedGamesList);

      setActiveGame((prev) => {
        const updatedThumb = mergedThumbs[prev.id];
        return updatedThumb ? { ...prev, thumbnail: updatedThumb } : prev;
      });

      setIsDbLoading(false);
    };

    void hydrateDatabases();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage quota errors
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(
        CUSTOM_SCREENSHOTS_STORAGE_KEY,
        JSON.stringify(customThumbnails)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [customThumbnails]);

  const handleUpdateGameThumbnail = async (
    gameId: string,
    newThumbnail: string | undefined
  ) => {
    // 1. Always persist screenshot update in IndexedDB
    try {
      await updateThumbnailInIndexedDb(gameId, newThumbnail);
    } catch {
      // Continue updating state
    }

    // 2. Also sync with server DB if available
    try {
      await fetch(`/api/db/games/${encodeURIComponent(gameId)}/thumbnail`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ thumbnail: newThumbnail ?? null }),
      });
    } catch {
      // Ignore server error when running client-only
    }

    setCustomThumbnails((prev) => {
      const next = { ...prev };
      if (newThumbnail) {
        next[gameId] = newThumbnail;
      } else {
        delete next[gameId];
      }
      return next;
    });

    setUploadedGames((prev) =>
      prev.map((g) =>
        g.id === gameId ? { ...g, thumbnail: newThumbnail } : g
      )
    );

    setFavorites((prev) =>
      prev.map((g) =>
        g.id === gameId ? { ...g, thumbnail: newThumbnail } : g
      )
    );

    if (activeGame.id === gameId) {
      setActiveGame((prev) => ({
        ...prev,
        thumbnail: newThumbnail ?? prev.fallbackImage,
      }));
    }
  };

  const scrollToPlayer = () => {
    const el = document.getElementById('player');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const resolveEmbedForGame = async (game: RetroGame): Promise<RetroGame | null> => {
    const mergedGame = applyThumbnailToGame(game, customThumbnails);
    if (mergedGame.localRom || mergedGame.embedUrl) return mergedGame;

    setIsResolving(true);
    setResolveError(null);
    try {
      const res = await fetch(
        `/api/retrogames/resolve?url=${encodeURIComponent(mergedGame.pageUrl)}`
      );
      const data = await res.json();
      if (!res.ok || !data.embedUrl) {
        setResolveError(
          data.error || '해당 게임의 임베드 프레임을 불러올 수 없습니다.'
        );
        return null;
      }

      const resolved: RetroGame = {
        ...mergedGame,
        id: data.id || mergedGame.id,
        title: data.title || mergedGame.title,
        platform: data.platform || mergedGame.platform,
        embedUrl: data.embedUrl,
        thumbnail: customThumbnails[mergedGame.id] || data.thumbnail || mergedGame.thumbnail,
      };
      return resolved;
    } catch {
      setResolveError('RetroGames.cc 서버와 통신하는 중 오류가 발생했습니다.');
      return null;
    } finally {
      setIsResolving(false);
    }
  };

  const handleSelectGame = async (game: RetroGame, autoPlay: boolean) => {
    const mergedGame = applyThumbnailToGame(game, customThumbnails);
    setResolveError(null);
    setActiveGame(mergedGame);
    setIsPlaying(false);
    scrollToPlayer();

    if (autoPlay) {
      if (mergedGame.localRom) {
        setIsPlaying(true);
        return;
      }
      const resolved = await resolveEmbedForGame(mergedGame);
      if (resolved) {
        setActiveGame(resolved);
        setIsPlaying(true);
      }
    }
  };

  const handleUploadRomGame = (
    game: RetroGame,
    targetCategory: Exclude<PlatformCategory, 'favorites'>,
    autoPlay: boolean
  ) => {
    setResolveError(null);
    setUploadedGames((prev) => [game, ...prev.filter((g) => g.id !== game.id)]);
    setPreferredCatalogTab(targetCategory);
    if (autoPlay) {
      setActiveGame(game);
      setIsPlaying(true);
      scrollToPlayer();
    }
  };

  const handleImportArchiveBundle = (
    importedGames: RetroGame[],
    importedThumbnails: Record<string, string>
  ) => {
    setCustomThumbnails((prev) => ({ ...prev, ...importedThumbnails }));
    setUploadedGames((prev) => {
      const map = new Map<string, RetroGame>();
      for (const g of prev) map.set(g.id, g);
      for (const ig of importedGames) map.set(ig.id, ig);
      return Array.from(map.values()).sort((a, b) =>
        (b.createdAt || '').localeCompare(a.createdAt || '')
      );
    });
    if (importedGames.length > 0) {
      setActiveGame(importedGames[0]);
      setIsPlaying(true);
      scrollToPlayer();
    }
  };

  const handleRemoveUploadedGame = async (id: string) => {
    try {
      await removeGameFromIndexedDb(id);
    } catch {
      // Ignore IndexedDB error
    }

    try {
      await fetch(`/api/db/games/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    } catch {
      // Ignore server error
    }

    setUploadedGames((prev) => {
      const target = prev.find((g) => g.id === id);
      if (target?.localRom?.blobUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(target.localRom.blobUrl);
      }
      return prev.filter((g) => g.id !== id);
    });

    setCustomThumbnails((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });

    if (activeGame.id === id) {
      setIsPlaying(false);
      setActiveGame(applyThumbnailToGame(FEATURED_GAMES[0], customThumbnails));
    }
  };

  const handleStartPlay = async () => {
    if (activeGame.localRom) {
      setIsPlaying(true);
      return;
    }
    const resolved = await resolveEmbedForGame(activeGame);
    if (resolved) {
      setActiveGame(resolved);
      setIsPlaying(true);
    }
  };

  const handleToggleFavorite = (game: RetroGame) => {
    if (game.localRom) return;
    const mergedGame = applyThumbnailToGame(game, customThumbnails);
    setFavorites((prev) => {
      const exists = prev.some((item) => item.pageUrl === mergedGame.pageUrl);
      if (exists) {
        return prev.filter((item) => item.pageUrl !== mergedGame.pageUrl);
      }
      return [mergedGame, ...prev];
    });
  };

  const isFavorite = favorites.some((item) => item.pageUrl === activeGame.pageUrl);

  return (
    <div className="min-h-screen flex flex-col bg-[#0F1115] text-[#F3F4F6]">
      <TopBar />

      <main className="flex-1">
        <CentralPlayer
          game={activeGame}
          isPlaying={isPlaying}
          isResolving={isResolving}
          resolveError={resolveError}
          isFavorite={isFavorite}
          onStartPlay={handleStartPlay}
          onStopPlay={() => setIsPlaying(false)}
          onToggleFavorite={handleToggleFavorite}
        />

        <RomUploaderBar
          uploadedGames={uploadedGames}
          customThumbnails={customThumbnails}
          activeGameId={activeGame.id}
          isDbLoading={isDbLoading}
          onUploadRomGame={handleUploadRomGame}
          onImportArchiveBundle={handleImportArchiveBundle}
          onSelectGame={handleSelectGame}
          onRemoveUploadedGame={handleRemoveUploadedGame}
          onUpdateGameThumbnail={handleUpdateGameThumbnail}
        />

        <CartridgeCatalog
          activeGameId={activeGame.id}
          favorites={favorites}
          uploadedGames={uploadedGames}
          preferredTab={preferredCatalogTab}
          customThumbnails={customThumbnails}
          onSelectGame={handleSelectGame}
          onToggleFavorite={handleToggleFavorite}
          onUpdateGameThumbnail={handleUpdateGameThumbnail}
        />

        <ControlsGuide />
      </main>

      <footer className="border-t border-white/8 bg-[#0F1115] py-8 px-6">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>gembrother · 브라우저 기반 레트로 게임 프리뷰 및 ROM 데이터베이스 플레이어</p>
          <div className="flex items-center gap-6">
            <a href="#player" className="hover:text-neutral-200 transition-colors">
              상단으로 이동
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
