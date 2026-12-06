import { useEffect, useState } from 'react';
import { TopBar } from './components/TopBar';
import { CentralPlayer } from './components/CentralPlayer';
import { RomUploaderBar } from './components/RomUploaderBar';
import { CartridgeCatalog, type CatalogTab } from './components/CartridgeCatalog';
import { ControlsGuide } from './components/ControlsGuide';
import { FEATURED_GAMES } from './data/featuredGames';
import type { PlatformCategory, RetroGame } from './types/game';

const FAVORITES_STORAGE_KEY = 'retrodeck_favorites_v1';

export default function App() {
  const [activeGame, setActiveGame] = useState<RetroGame>(FEATURED_GAMES[0]);
  const [uploadedGames, setUploadedGames] = useState<RetroGame[]>([]);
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

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage quota errors
    }
  }, [favorites]);

  const scrollToPlayer = () => {
    const el = document.getElementById('player');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const resolveEmbedForGame = async (game: RetroGame): Promise<RetroGame | null> => {
    if (game.localRom || game.embedUrl) return game;

    setIsResolving(true);
    setResolveError(null);
    try {
      const res = await fetch(
        `/api/retrogames/resolve?url=${encodeURIComponent(game.pageUrl)}`
      );
      const data = await res.json();
      if (!res.ok || !data.embedUrl) {
        setResolveError(
          data.error || '해당 게임의 임베드 프레임을 불러올 수 없습니다.'
        );
        return null;
      }

      const resolved: RetroGame = {
        ...game,
        id: data.id || game.id,
        title: data.title || game.title,
        platform: data.platform || game.platform,
        embedUrl: data.embedUrl,
        thumbnail: data.thumbnail || game.thumbnail,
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
    setResolveError(null);
    setActiveGame(game);
    setIsPlaying(false);
    scrollToPlayer();

    if (autoPlay) {
      if (game.localRom) {
        setIsPlaying(true);
        return;
      }
      const resolved = await resolveEmbedForGame(game);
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
    setUploadedGames((prev) => [game, ...prev]);
    setPreferredCatalogTab(targetCategory);
    if (autoPlay) {
      setActiveGame(game);
      setIsPlaying(true);
      scrollToPlayer();
    }
  };

  const handleRemoveUploadedGame = (id: string) => {
    setUploadedGames((prev) => {
      const target = prev.find((g) => g.id === id);
      if (target?.localRom?.blobUrl) {
        URL.revokeObjectURL(target.localRom.blobUrl);
      }
      return prev.filter((g) => g.id !== id);
    });

    if (activeGame.id === id) {
      setIsPlaying(false);
      setActiveGame(FEATURED_GAMES[0]);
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
    setFavorites((prev) => {
      const exists = prev.some((item) => item.pageUrl === game.pageUrl);
      if (exists) {
        return prev.filter((item) => item.pageUrl !== game.pageUrl);
      }
      return [game, ...prev];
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
          activeGameId={activeGame.id}
          onUploadRomGame={handleUploadRomGame}
          onSelectGame={handleSelectGame}
          onRemoveUploadedGame={handleRemoveUploadedGame}
        />

        <CartridgeCatalog
          activeGameId={activeGame.id}
          favorites={favorites}
          uploadedGames={uploadedGames}
          preferredTab={preferredCatalogTab}
          onSelectGame={handleSelectGame}
          onToggleFavorite={handleToggleFavorite}
        />

        <ControlsGuide />
      </main>

      <footer className="border-t border-white/8 bg-[#0F1115] py-8 px-6">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>Gembrother · 브라우저 기반 레트로 게임 프리뷰 및 ROM 플레이어</p>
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
