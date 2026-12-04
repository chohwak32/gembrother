import { useEffect, useState } from 'react';
import { TopBar } from './components/TopBar';
import { CentralPlayer } from './components/CentralPlayer';
import { UrlConnectorBar } from './components/UrlConnectorBar';
import { CartridgeCatalog } from './components/CartridgeCatalog';
import { ControlsGuide } from './components/ControlsGuide';
import { FEATURED_GAMES, pickFallbackArt } from './data/featuredGames';
import type { RetroGame } from './types/game';

const FAVORITES_STORAGE_KEY = 'retrodeck_favorites_v1';

export default function App() {
  const [activeGame, setActiveGame] = useState<RetroGame>(FEATURED_GAMES[0]);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isResolving, setIsResolving] = useState<boolean>(false);
  const [resolveError, setResolveError] = useState<string | null>(null);
  const [urlError, setUrlError] = useState<string | null>(null);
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
    if (game.embedUrl) return game;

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
    setUrlError(null);
    setActiveGame(game);
    setIsPlaying(false);
    scrollToPlayer();

    if (autoPlay) {
      const resolved = await resolveEmbedForGame(game);
      if (resolved) {
        setActiveGame(resolved);
        setIsPlaying(true);
      }
    }
  };

  const handleStartPlay = async () => {
    const resolved = await resolveEmbedForGame(activeGame);
    if (resolved) {
      setActiveGame(resolved);
      setIsPlaying(true);
    }
  };

  const handleConnectUrl = async (rawUrl: string) => {
    setUrlError(null);
    setResolveError(null);
    setIsResolving(true);
    try {
      const res = await fetch(
        `/api/retrogames/resolve?url=${encodeURIComponent(rawUrl)}`
      );
      const data = await res.json();
      if (!res.ok || !data.embedUrl) {
        setUrlError(
          data.error || '올바른 RetroGames.cc 게임 URL을 입력해 주세요.'
        );
        return;
      }

      const connectedGame: RetroGame = {
        id: data.id || `custom-${Date.now()}`,
        title: data.title || 'RetroGames.cc Game',
        platform: data.platform || 'Retro',
        pageUrl: data.pageUrl,
        embedUrl: data.embedUrl,
        thumbnail: data.thumbnail,
        fallbackImage: pickFallbackArt(data.platform || '', data.title || ''),
      };

      setActiveGame(connectedGame);
      setIsPlaying(true);
      scrollToPlayer();
    } catch {
      setUrlError('RetroGames.cc 연결에 실패했습니다. URL을 확인해 주세요.');
    } finally {
      setIsResolving(false);
    }
  };

  const handleToggleFavorite = (game: RetroGame) => {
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

        <UrlConnectorBar
          onSelectGame={handleSelectGame}
          onConnectUrl={handleConnectUrl}
          isResolvingUrl={isResolving}
          urlError={urlError}
        />

        <CartridgeCatalog
          activeGameId={activeGame.id}
          favorites={favorites}
          onSelectGame={handleSelectGame}
          onToggleFavorite={handleToggleFavorite}
        />

        <ControlsGuide />
      </main>

      <footer className="border-t border-white/8 bg-[#0F1115] py-8 px-6">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>Gembrother · 브라우저 기반 레트로 게임 프리뷰 및 플레이어</p>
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
