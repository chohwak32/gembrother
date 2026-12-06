import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Loader2,
  Star,
  ChevronDown,
  Database,
  ImagePlus,
  RotateCcw,
  X,
  Check,
  Link2,
} from 'lucide-react';
import type { PlatformCategory, RetroGame } from '../types/game';
import { FEATURED_GAMES, pickFallbackArt } from '../data/featuredGames';
import { GameArtwork } from './GameArtwork';

interface CartridgeCatalogProps {
  activeGameId: string;
  favorites: RetroGame[];
  uploadedGames: RetroGame[];
  preferredTab?: CatalogTab;
  customThumbnails: Record<string, string>;
  onSelectGame: (game: RetroGame, autoPlay: boolean) => void;
  onToggleFavorite: (game: RetroGame) => void;
  onUpdateGameThumbnail: (gameId: string, newThumbnail: string | undefined) => void;
}

export type CatalogTab = 'featured' | PlatformCategory;

const TABS: { id: CatalogTab; label: string }[] = [
  { id: 'featured', label: '전체 인기 게임' },
  { id: 'arcade', label: 'Arcade' },
  { id: 'nes', label: 'NES' },
  { id: 'snes', label: 'SNES' },
  { id: 'genesis', label: 'Genesis' },
  { id: 'gba', label: 'GBA' },
  { id: 'gb', label: 'GB' },
  { id: 'gbc', label: 'GBC' },
  { id: 'n64', label: 'N64' },
  { id: 'psx', label: 'PlayStation' },
  { id: 'popular', label: 'GemBrother홈' },
  { id: 'favorites', label: '즐겨찾기' },
];

export function CartridgeCatalog({
  activeGameId,
  favorites,
  uploadedGames,
  preferredTab,
  customThumbnails,
  onSelectGame,
  onToggleFavorite,
  onUpdateGameThumbnail,
}: CartridgeCatalogProps) {
  const [selectedTab, setSelectedTab] = useState<CatalogTab>('featured');
  const [remoteGames, setRemoteGames] = useState<RetroGame[]>([]);
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // 스크린샷 수정 편집기 상태
  const [editingGame, setEditingGame] = useState<RetroGame | null>(null);
  const [imageUrlInput, setImageUrlInput] = useState<string>('');
  const [imagePreviewInput, setImagePreviewInput] = useState<string | undefined>(undefined);
  const editFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (preferredTab) {
      setSelectedTab(preferredTab);
    }
  }, [preferredTab]);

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
      setRemoteGames([]);
      setHasMore(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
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
      .catch(() => {
        if (cancelled) return;
        // Fallback smoothly to built-in games without blocking the user with an error screen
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

  const openScreenshotEditor = (game: RetroGame) => {
    const currentThumb = customThumbnails[game.id] ?? game.thumbnail;
    setEditingGame(game);
    setImageUrlInput(
      currentThumb && !currentThumb.startsWith('data:') ? currentThumb : ''
    );
    setImagePreviewInput(currentThumb || game.fallbackImage);
  };

  const handleEditFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImagePreviewInput(reader.result);
        setImageUrlInput('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveScreenshot = () => {
    if (!editingGame) return;
    const trimmedUrl = imageUrlInput.trim();
    const finalSrc = trimmedUrl || imagePreviewInput;
    onUpdateGameThumbnail(editingGame.id, finalSrc);
    setEditingGame(null);
  };

  const handleResetScreenshot = () => {
    if (!editingGame) return;
    onUpdateGameThumbnail(editingGame.id, undefined);
    setImageUrlInput('');
    setImagePreviewInput(editingGame.thumbnail || editingGame.fallbackImage);
    setEditingGame(null);
  };

  const categoryUploadedCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const ug of uploadedGames) {
      if (ug.category) {
        map.set(ug.category, (map.get(ug.category) || 0) + 1);
      }
    }
    return map;
  }, [uploadedGames]);

  const matchingUploadedGames = useMemo(() => {
    if (selectedTab === 'favorites') return [];
    if (selectedTab === 'featured') return uploadedGames;
    return uploadedGames.filter((ug) => ug.category === selectedTab);
  }, [uploadedGames, selectedTab]);

  const builtInCategoryGames = useMemo(() => {
    if (selectedTab === 'featured' || selectedTab === 'popular') return FEATURED_GAMES;
    if (selectedTab === 'favorites') return favorites;
    return FEATURED_GAMES.filter((g) => g.category === selectedTab);
  }, [selectedTab, favorites]);

  const displayedGames = useMemo(() => {
    if (selectedTab === 'favorites') return favorites;
    const seenIds = new Set<string>();
    const combined: RetroGame[] = [];

    for (const g of matchingUploadedGames) {
      if (!seenIds.has(g.id)) {
        seenIds.add(g.id);
        combined.push(g);
      }
    }
    for (const g of builtInCategoryGames) {
      if (!seenIds.has(g.id)) {
        seenIds.add(g.id);
        combined.push(g);
      }
    }
    for (const g of remoteGames) {
      if (!seenIds.has(g.id)) {
        seenIds.add(g.id);
        combined.push(g);
      }
    }
    return combined;
  }, [selectedTab, favorites, matchingUploadedGames, builtInCategoryGames, remoteGames]);

  const favoriteIds = new Set(favorites.map((f) => f.pageUrl));
  const currentTabLabel =
    TABS.find((t) => t.id === selectedTab)?.label || '카테고리';

  return (
    <section id="catalog" className="py-12 px-6 border-t border-white/8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                아케이드 &amp; 콘솔 게임 라이브러리
              </h2>
              <p className="mt-1 text-sm text-neutral-400">
                홈페이지에 저장된 ROM 게임과 내장 클래식 타이틀을 클릭 한 번으로 바로 실행합니다.
              </p>
            </div>
            <p className="font-mono-tabular text-xs text-neutral-400">
              {currentTabLabel} · 총 {displayedGames.length}개 게임
              {matchingUploadedGames.length > 0
                ? ` · 저장된 ROM ${matchingUploadedGames.length}개`
                : ''}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="콘솔 기종 필터"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-[#171A22] p-1 border border-white/8"
          >
            {TABS.map((tab) => {
              const isActive = selectedTab === tab.id;
              const uploadedInTab =
                tab.id === 'featured'
                  ? uploadedGames.length
                  : categoryUploadedCountMap.get(tab.id) || 0;

              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#E63946] text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.id === 'favorites' && favorites.length > 0 && (
                    <span className="font-mono-tabular text-[11px] opacity-90">
                      ({favorites.length})
                    </span>
                  )}
                  {tab.id !== 'favorites' && uploadedInTab > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 font-mono-tabular text-[10px] ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      +{uploadedInTab}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 스크린샷 수정 모달/패널 */}
        {editingGame && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${editingGame.title} 스크린샷 수정`}
            className="mb-6 rounded-2xl border border-[#E63946]/40 bg-[#171A22] p-5 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <span className="inline-block rounded bg-[#E63946]/15 px-2 py-0.5 text-[11px] font-semibold text-[#FCA5A5]">
                  {currentTabLabel} · {editingGame.platform}
                </span>
                <h3 className="mt-1 text-base font-bold text-white">
                  &apos;{editingGame.title}&apos; 스크린샷 수정
                </h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  이미지 파일을 업로드하거나 이미지 URL을 입력해 해당 카테고리 카드의 스크린샷을 영구 변경할 수 있습니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingGame(null)}
                aria-label="스크린샷 수정 닫기"
                className="rounded-lg border border-white/10 bg-[#0F1115] p-1.5 text-neutral-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              <div className="md:col-span-5">
                <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-white/10 bg-[#0F1115]">
                  <GameArtwork
                    thumbnail={imageUrlInput.trim() || imagePreviewInput}
                    fallbackImage={editingGame.fallbackImage}
                    alt={`${editingGame.title} 새 스크린샷 미리보기`}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              <div className="md:col-span-7 space-y-4">
                <div>
                  <input
                    ref={editFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleEditFileUpload}
                    className="hidden"
                  />
                  <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                    1. 내 컴퓨터에서 스크린샷 이미지 선택
                  </label>
                  <button
                    type="button"
                    onClick={() => editFileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-[#0F1115] px-4 py-2.5 text-xs font-medium text-white hover:border-white/25 cursor-pointer"
                  >
                    <ImagePlus className="h-4 w-4 text-[#E63946]" aria-hidden="true" />
                    <span>이미지 파일 불러오기 (.png, .jpg, .webp)</span>
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="custom-screenshot-url"
                    className="block text-xs font-medium text-neutral-300 mb-1.5"
                  >
                    2. 또는 이미지 주소(URL) 직접 입력
                  </label>
                  <div className="relative flex items-center">
                    <Link2
                      className="pointer-events-none absolute left-3 h-4 w-4 text-neutral-500"
                      aria-hidden="true"
                    />
                    <input
                      id="custom-screenshot-url"
                      type="url"
                      value={imageUrlInput}
                      onChange={(e) => {
                        setImageUrlInput(e.target.value);
                        if (e.target.value.trim()) {
                          setImagePreviewInput(e.target.value.trim());
                        }
                      }}
                      placeholder="https://example.com/screenshot.png"
                      className="w-full rounded-lg border border-white/12 bg-[#0F1115] py-2.5 pl-9 pr-3 text-xs text-white placeholder-neutral-500 focus:border-[#E63946] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/8">
                  <button
                    type="button"
                    onClick={handleResetScreenshot}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0F1115] px-3.5 py-2 text-xs font-medium text-neutral-300 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>기본 스크린샷으로 복원</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingGame(null)}
                      className="rounded-lg border border-white/10 bg-[#0F1115] px-4 py-2 text-xs font-medium text-neutral-300 hover:text-white cursor-pointer"
                    >
                      취소
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveScreenshot}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#E63946] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D62839] cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>스크린샷 저장</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {isLoading && displayedGames.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-white/8 bg-[#171A22] py-16 text-neutral-400 gap-3">
            <Loader2 className="h-6 w-6 animate-spin text-[#E63946]" aria-hidden="true" />
            <p className="text-sm">게임 목록을 불러오는 중입니다...</p>
          </div>
        ) : displayedGames.length === 0 ? (
          <div className="rounded-2xl border border-white/8 bg-[#171A22] p-12 text-center text-sm text-neutral-400">
            {selectedTab === 'favorites'
              ? '아직 즐겨찾기한 게임이 없습니다. 중앙 플레이어나 카드에서 별표 버튼을 눌러 추가해 보세요.'
              : '이 카테고리에 등록된 게임이 없습니다. 상단 ROM 업로드 영역에서 게임 파일을 추가해 보세요.'}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {displayedGames.map((game) => {
                const isSelected = game.id === activeGameId;
                const isFav = favoriteIds.has(game.pageUrl);
                const isLocal = Boolean(game.localRom);
                const effectiveThumbnail =
                  customThumbnails[game.id] ?? game.thumbnail;
                const hasCustomShot = Boolean(customThumbnails[game.id]);

                return (
                  <article
                    key={game.id}
                    className={`group flex flex-col overflow-hidden rounded-xl border transition-colors ${
                      isSelected
                        ? 'border-[#E63946]/70 bg-[#1B1F29]'
                        : isLocal
                          ? 'border-emerald-500/35 bg-[#171A22] hover:border-emerald-400/60'
                          : 'border-white/8 bg-[#171A22] hover:border-white/20'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0F1115]">
                      <button
                        type="button"
                        onClick={() => onSelectGame(game, true)}
                        className="h-full w-full block text-left cursor-pointer"
                        aria-label={`${game.title} 바로 실행`}
                      >
                        <GameArtwork
                          thumbnail={effectiveThumbnail}
                          fallbackImage={game.fallbackImage}
                          alt={game.title}
                          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                      </button>

                      {isLocal && (
                        <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-md bg-emerald-600/95 px-2 py-0.5 text-[11px] font-semibold text-white shadow">
                          <Database className="h-3 w-3" aria-hidden="true" />
                          <span>저장된 ROM</span>
                        </span>
                      )}

                      {hasCustomShot && !isLocal && (
                        <span className="absolute top-2.5 left-2.5 inline-flex items-center rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-medium text-emerald-300 border border-emerald-400/30">
                          수정된 스크린샷
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openScreenshotEditor(game);
                        }}
                        title="스크린샷 수정"
                        aria-label={`${game.title} 스크린샷 수정`}
                        className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg bg-black/75 hover:bg-[#E63946] px-2.5 py-1.5 text-[11px] font-medium text-white border border-white/15 transition-colors cursor-pointer"
                      >
                        <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>스크린샷 수정</span>
                      </button>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-neutral-400">
                          <span className="truncate">
                            {game.platform}
                            {game.genre ? ` · ${game.genre}` : ''}
                            {game.year ? ` · ${game.year}` : ''}
                          </span>
                          {!isLocal && (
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
                          )}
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
