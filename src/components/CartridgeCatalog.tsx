import { useEffect, useState } from 'react';
import { Play, Loader2, Star, ChevronDown } from 'lucide-react';
import type { PlatformCategory, RetroGame } from '../types/game';
import { FEATURED_GAMES, pickFallbackArt } from '../data/featuredGames';
import { GameArtwork } from './GameArtwork';

interface CartridgeCatalogProps {
  activeGameId: string;
  favorites: RetroGame[];
  onSelectGame: (game: RetroGame, autoPlay: boolean) => void;
  onToggleFavorite: (game: RetroGame) => void;
}

type CatalogTab = 'featured' | PlatformCategory;

const TABS: { id: CatalogTab; label: string }[] = [
  { id: 'featured', label: '인기 클래식' },
  { id: 'popular', label: 'RetroGames 홈' },
  { id: 'arcade', label: 'Arcade' },
  { id: 'nes', label: 'NES' },
  { id: 'snes', label: 'SNES' },
  { id: 'genesis', label: 'Genesis' },
  { id: 'gba', label: 'GBA' },
  { id: 'gb', label: 'GB' },
  { id: 'n64', label: 'N64' },
  { id: 'psx', label: 'PlayStation' },
  { id: 'favorites', label: '즐겨찾기' },
];

export function CartridgeCatalog({
  activeGameId,
  favorites,
  onSelectGame,
  onToggleFavorite,
}: CartridgeCatalogProps) {
  const [selectedTab, setSelectedTab] = useState<CatalogTab>('featured');
  const [remoteGames, setRemoteGames] = useState<RetroGame[]>([]);
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mapServerGames = (
    items: {
      id: string;
      title: string;
      platform: string;
      pageUrl: string;
      thumbnail?: string;
    }[]
  ): RetroGame[] =>
    items.map((item) => ({
      id: item.id,
      title: item.title,
      platform: item.platform,
      pageUrl: item.pageUrl,
      thumbnail: item.thumbnail,
      fallbackImage: pickFallbackArt(item.platform, item.title),
    }));

  useEffect(() => {
    if (selectedTab === 'featured' || selectedTab === 'favorites') {
      setError(null);
      setHasMore(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);
    setPage(1);

    fetch(`/api/retrogames/catalog?category=${encodeURIComponent(selectedTab)}&page=1`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '목록을 불러오지 못했습니다.');
        return data;
      })
      .then((data) => {
        if (cancelled) return;
        setRemoteGames(mapServerGames(data.games || []));
        setHasMore(Boolean(data.hasMore));
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : '목록 로딩 실패');
        setRemoteGames([]);
        setHasMore(false);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedTab]);

  const handleLoadMore = async () => {
    if (isLoadingMore || !hasMore) return;
    const nextPage = page + 1;
    setIsLoadingMore(true);
    try {
      const res = await fetch(
        `/api/retrogames/catalog?category=${encodeURIComponent(selectedTab)}&page=${nextPage}`
      );
      const data = await res.json();
      if (res.ok && Array.isArray(data.games)) {
        const incoming = mapServerGames(data.games);
        setRemoteGames((prev) => {
          const existing = new Set(prev.map((g) => g.pageUrl));
          return [...prev, ...incoming.filter((g) => !existing.has(g.pageUrl))];
        });
        setPage(nextPage);
        setHasMore(Boolean(data.hasMore));
      }
    } catch {
      // Keep current list on transient load-more failure
    } finally {
      setIsLoadingMore(false);
    }
  };

  const displayedGames =
    selectedTab === 'featured'
      ? FEATURED_GAMES
      : selectedTab === 'favorites'
        ? favorites
        : remoteGames;

  const favoriteIds = new Set(favorites.map((f) => f.pageUrl));

  return (
    <section id="catalog" className="py-12 px-6 border-t border-white/8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                카트리지 라이브러리
              </h2>
              <p className="mt-1 text-sm text-neutral-400">
                RetroGames.cc의 검증된 클래식 타이틀과 기종별 전체 카탈로그를 바로 실행할 수 있습니다.
              </p>
            </div>
            <p className="font-mono-tabular text-xs text-neutral-400">
              표시 중인 게임 {displayedGames.length}개
            </p>
          </div>

          <div
            role="tablist"
            aria-label="콘솔 기종 필터"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-[#171A22] p-1 border border-white/8"
          >
            {TABS.map((tab) => {
              const isActive = selectedTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedTab(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#E63946] text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                  {tab.id === 'favorites' && favorites.length > 0
                    ? ` (${favorites.length})`
                    : ''}
                </button>
              );
            })}
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-white/8 bg-[#171A22] py-16 text-neutral-400 gap-3">
            <Loader2 className="h-6 w-6 animate-spin text-[#E63946]" aria-hidden="true" />
            <p className="text-sm">RetroGames.cc에서 실시간 게임 목록을 가져오는 중입니다...</p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-white/8 bg-[#171A22] p-8 text-center">
            <p className="text-sm text-[#FCA5A5]">{error}</p>
            <button
              type="button"
              onClick={() => setSelectedTab('featured')}
              className="mt-4 rounded-lg bg-[#252A36] px-4 py-2 text-xs font-medium text-white hover:bg-[#2F3646] cursor-pointer"
            >
              인기 클래식 보기로 전환
            </button>
          </div>
        ) : displayedGames.length === 0 ? (
          <div className="rounded-2xl border border-white/8 bg-[#171A22] p-12 text-center text-sm text-neutral-400">
            {selectedTab === 'favorites'
              ? '아직 즐겨찾기한 게임이 없습니다. 중앙 플레이어나 카드에서 별표 버튼을 눌러 추가해 보세요.'
              : '표시할 게임이 없습니다.'}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {displayedGames.map((game) => {
                const isSelected = game.id === activeGameId;
                const isFav = favoriteIds.has(game.pageUrl);
                return (
                  <article
                    key={game.pageUrl}
                    className={`group flex flex-col overflow-hidden rounded-xl border transition-colors ${
                      isSelected
                        ? 'border-[#E63946]/70 bg-[#1B1F29]'
                        : 'border-white/8 bg-[#171A22] hover:border-white/20'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectGame(game, false)}
                      className="relative aspect-[4/3] w-full overflow-hidden bg-[#0F1115] text-left cursor-pointer"
                      aria-label={`${game.title} 프리뷰 보기`}
                    >
                      <GameArtwork
                        thumbnail={game.thumbnail}
                        fallbackImage={game.fallbackImage}
                        alt={game.title}
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                    </button>

                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-neutral-400">
                          <span className="truncate">
                            {game.platform}
                            {game.genre ? ` · ${game.genre}` : ''}
                            {game.year ? ` · ${game.year}` : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(game)}
                            aria-label={isFav ? '즐겨찾기 해제' : '즐겨찾기 추가'}
                            aria-pressed={isFav}
                            className={`p-1 rounded transition-colors cursor-pointer shrink-0 ${
                              isFav
                                ? 'text-[#FBBF24]'
                                : 'text-neutral-500 hover:text-neutral-200'
                            }`}
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`}
                              aria-hidden="true"
                            />
                          </button>
                        </div>

                        <h3 className="mt-1.5 line-clamp-2 text-sm font-semibold text-white">
                          {game.title}
                        </h3>
                      </div>

                      <div className="mt-4 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectGame(game, false)}
                          className="flex-1 rounded-lg border border-white/10 bg-[#0F1115] px-3 py-2 text-xs font-medium text-neutral-200 transition-colors hover:bg-[#252A36] hover:text-white cursor-pointer whitespace-nowrap"
                        >
                          프리뷰 선택
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectGame(game, true)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#E63946] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#D62839] cursor-pointer whitespace-nowrap"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                          <span>바로 실행</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {hasMore && (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={isLoadingMore}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-[#171A22] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#252A36] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  {isLoadingMore ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{isLoadingMore ? '불러오는 중...' : '더 많은 게임 불러오기'}</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
