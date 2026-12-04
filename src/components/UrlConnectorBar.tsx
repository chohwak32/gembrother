import { useState } from 'react';
import { Search, Link2, Loader2, Play, X } from 'lucide-react';
import type { RetroGame } from '../types/game';
import { pickFallbackArt } from '../data/featuredGames';
import { GameArtwork } from './GameArtwork';

interface UrlConnectorBarProps {
  onSelectGame: (game: RetroGame, autoPlay: boolean) => void;
  onConnectUrl: (url: string) => Promise<void>;
  isResolvingUrl: boolean;
  urlError: string | null;
}

export function UrlConnectorBar({
  onSelectGame,
  onConnectUrl,
  isResolvingUrl,
  urlError,
}: UrlConnectorBarProps) {
  const [mode, setMode] = useState<'search' | 'url'>('search');
  const [searchQuery, setSearchQuery] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<RetroGame[] | null>(null);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    setIsSearching(true);
    setSearchError(null);
    try {
      const res = await fetch(`/api/retrogames/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (!res.ok) {
        setSearchError(data.error || '검색 중 오류가 발생했습니다.');
        setSearchResults([]);
        return;
      }
      const mapped: RetroGame[] = (data.games || []).map(
        (item: {
          id: string;
          title: string;
          platform: string;
          pageUrl: string;
          thumbnail?: string;
        }) => ({
          id: item.id,
          title: item.title,
          platform: item.platform,
          pageUrl: item.pageUrl,
          thumbnail: item.thumbnail,
          fallbackImage: pickFallbackArt(item.platform, item.title),
        })
      );
      setSearchResults(mapped);
    } catch {
      setSearchError('RetroGames.cc 검색 서버에 연결하지 못했습니다.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    await onConnectUrl(trimmed);
  };

  const quickKeywords = ['Metal Slug', 'Street Fighter', 'Sonic', 'Tetris', 'Pokemon', 'Contra'];

  return (
    <section id="connect" className="py-8 px-6 border-t border-white/8 bg-[#12151B]">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
              RetroGames.cc 실시간 검색 &amp; URL 연결
            </h2>
            <p className="mt-1 text-sm text-neutral-400">
              원하는 고전 게임 제목을 검색하거나 RetroGames.cc 게임 주소를 붙여넣어 중앙 화면에 즉시 연결하세요.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="연결 방식 선택"
            className="inline-flex items-center rounded-lg bg-[#0F1115] p-1 border border-white/8 self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'search'}
              onClick={() => setMode('search')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'search'
                  ? 'bg-[#252A36] text-white'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              게임 제목 검색
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'url'}
              onClick={() => setMode('url')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'url'
                  ? 'bg-[#252A36] text-white'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              URL 직접 연결
            </button>
          </div>
        </div>

        {mode === 'search' ? (
          <div>
            <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="예: Metal Slug, Mario, Tekken, King of Fighters..."
                  aria-label="RetroGames.cc 게임 검색어"
                  className="w-full rounded-lg border border-white/12 bg-[#0F1115] py-3 pl-10 pr-4 text-sm text-white placeholder:text-neutral-500 focus:border-[#E63946] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={isSearching || !searchQuery.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#E63946] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#D62839] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                {isSearching ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Search className="h-4 w-4" aria-hidden="true" />
                )}
                <span>검색하기</span>
              </button>
            </form>

            {/* Quick Search Suggestions */}
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-neutral-400">
              <span>추천 검색어:</span>
              {quickKeywords.map((kw) => (
                <button
                  key={kw}
                  type="button"
                  onClick={() => {
                    setSearchQuery(kw);
                  }}
                  className="rounded-md border border-white/10 bg-[#171A22] px-2.5 py-1 text-neutral-300 hover:border-white/25 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {kw}
                </button>
              ))}
            </div>

            {searchError && (
              <p role="alert" className="mt-4 text-sm text-[#FCA5A5]">
                {searchError}
              </p>
            )}

            {searchResults !== null && (
              <div className="mt-6">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-medium text-neutral-300">
                    검색 결과 <span className="font-mono-tabular text-white">{searchResults.length}</span>건
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchResults(null)}
                    className="inline-flex items-center gap-1 text-xs text-neutral-400 hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>결과 닫기</span>
                  </button>
                </div>

                {searchResults.length === 0 ? (
                  <div className="rounded-xl border border-white/8 bg-[#171A22] p-6 text-center text-sm text-neutral-400">
                    일치하는 게임을 찾지 못했습니다. 영문 게임명으로 다시 검색해 보세요.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {searchResults.slice(0, 8).map((item) => (
                      <div
                        key={item.id}
                        className="group flex flex-col overflow-hidden rounded-xl border border-white/8 bg-[#171A22] transition-colors hover:border-white/20"
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden bg-[#0F1115]">
                          <GameArtwork
                            thumbnail={item.thumbnail}
                            fallbackImage={item.fallbackImage}
                            alt={item.title}
                            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                          />
                        </div>
                        <div className="flex flex-1 flex-col justify-between p-3.5">
                          <div>
                            <p className="text-xs text-neutral-400">{item.platform}</p>
                            <h3 className="mt-1 line-clamp-2 text-sm font-semibold text-white">
                              {item.title}
                            </h3>
                          </div>
                          <div className="mt-3 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onSelectGame(item, false)}
                              className="flex-1 rounded-md border border-white/12 bg-[#0F1115] px-2.5 py-1.5 text-xs font-medium text-neutral-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                            >
                              프리뷰
                            </button>
                            <button
                              type="button"
                              onClick={() => onSelectGame(item, true)}
                              className="inline-flex flex-1 items-center justify-center gap-1 rounded-md bg-[#E63946] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#D62839] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                              <span>실행</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div>
            <form onSubmit={handleUrlSubmit} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Link2
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
                  aria-hidden="true"
                />
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://www.retrogames.cc/arcade-games/metal-slug-super-vehicle-001.html"
                  aria-label="RetroGames.cc 게임 페이지 URL"
                  className="w-full rounded-lg border border-white/12 bg-[#0F1115] py-3 pl-10 pr-4 text-sm text-white placeholder:text-neutral-500 focus:border-[#E63946] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={isResolvingUrl || !urlInput.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#E63946] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#D62839] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                {isResolvingUrl ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                )}
                <span>중앙 화면에 연결</span>
              </button>
            </form>
            <p className="mt-2.5 text-xs text-neutral-400">
              RetroGames.cc 사이트에서 마음에 드는 게임의 상세 페이지 주소나 `/embed/` 주소를 복사해 붙여넣으면 바로 플레이할 수 있습니다.
            </p>
            {urlError && (
              <p role="alert" className="mt-2 text-sm text-[#FCA5A5]">
                {urlError}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
