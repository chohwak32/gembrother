import { useMemo, useRef, useState } from 'react';
import {
  Play,
  RotateCcw,
  Maximize2,
  Star,
  ExternalLink,
  Square,
  Monitor,
  Loader2,
  HardDrive,
} from 'lucide-react';
import type { RetroGame } from '../types/game';
import { GameArtwork } from './GameArtwork';

interface CentralPlayerProps {
  game: RetroGame;
  isPlaying: boolean;
  isResolving: boolean;
  resolveError: string | null;
  isFavorite: boolean;
  onStartPlay: () => void;
  onStopPlay: () => void;
  onToggleFavorite: (game: RetroGame) => void;
}

function resolveAbsoluteAssetUrl(rawUrl: string): string {
  if (!rawUrl) return '';
  if (rawUrl.startsWith('/')) {
    return `${window.location.origin}${rawUrl}`;
  }
  return rawUrl;
}

function buildEmulatorSrcDoc(game: RetroGame): string {
  const local = game.localRom!;
  const safeTitle = JSON.stringify(game.title);
  const safeCore = JSON.stringify(local.core);
  const safeRomUrl = JSON.stringify(resolveAbsoluteAssetUrl(local.blobUrl));
  const safeBiosUrl = local.biosUrl
    ? JSON.stringify(resolveAbsoluteAssetUrl(local.biosUrl))
    : '""';

  return `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        background: #0A0C10;
        overflow: hidden;
      }
      #game {
        width: 100%;
        height: 100%;
      }
    </style>
  </head>
  <body>
    <div id="game"></div>
    <script>
      window.EJS_player = '#game';
      window.EJS_core = ${safeCore};
      window.EJS_gameName = ${safeTitle};
      window.EJS_gameUrl = ${safeRomUrl};
      window.EJS_pathtodata = 'https://cdn.emulatorjs.org/stable/data/';
      window.EJS_startOnLoaded = true;
      window.EJS_color = '#E63946';
      window.EJS_backgroundColor = '#0A0C10';
      if (${safeBiosUrl}) {
        window.EJS_biosUrl = ${safeBiosUrl};
      }
    </script>
    <script src="https://cdn.emulatorjs.org/stable/data/loader.js"></script>
  </body>
</html>`;
}

export function CentralPlayer({
  game,
  isPlaying,
  isResolving,
  resolveError,
  isFavorite,
  onStartPlay,
  onStopPlay,
  onToggleFavorite,
}: CentralPlayerProps) {
  const [aspectMode, setAspectMode] = useState<'4:3' | '16:9'>('4:3');
  const [scanlines, setScanlines] = useState<boolean>(true);
  const [iframeLoaded, setIframeLoaded] = useState<boolean>(false);
  const [reloadNonce, setReloadNonce] = useState<number>(0);
  const monitorRef = useRef<HTMLDivElement | null>(null);

  const isLocalRom = Boolean(game.localRom);
  const canPlay = isLocalRom || Boolean(game.embedUrl);

  const localSrcDoc = useMemo(() => {
    if (!game.localRom) return undefined;
    return buildEmulatorSrcDoc(game);
  }, [game]);

  const handleReload = () => {
    setIframeLoaded(false);
    setReloadNonce((n) => n + 1);
  };

  const handleFullscreen = async () => {
    const el = monitorRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      // Fullscreen may be restricted by host iframe sandbox; fail gracefully
    }
  };

  const aspectClass =
    aspectMode === '4:3'
      ? 'aspect-[4/3] max-w-3xl mx-auto'
      : 'aspect-[16/9] max-w-5xl mx-auto';

  return (
    <section id="player" className="pt-8 pb-10 px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-col items-center text-center">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            레트로 게임 프리뷰 &amp; 플레이
          </h1>
        </div>

        {/* Central Retro Monitor Housing */}
        <div className="rounded-2xl border border-white/10 bg-[#171A22] p-4 sm:p-6 shadow-2xl">
          {/* Screen Viewport */}
          <div
            ref={monitorRef}
            className={`relative w-full overflow-hidden rounded-xl border border-white/10 bg-[#0A0C10] transition-all duration-200 ${aspectClass}`}
          >
            {isPlaying && canPlay ? (
              <>
                {!iframeLoaded && (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#0A0C10] text-neutral-300 gap-3">
                    <Loader2 className="h-8 w-8 animate-spin text-[#E63946]" aria-hidden="true" />
                    <p className="text-sm font-medium">
                      {isLocalRom
                        ? '레트로 에뮬레이터 엔진을 초기화하는 중입니다...'
                        : 'RetroGames.cc 게임 화면을 불러오는 중입니다...'}
                    </p>
                  </div>
                )}

                {isLocalRom && localSrcDoc ? (
                  <iframe
                    key={`${game.id}-${game.localRom?.blobUrl}-${reloadNonce}`}
                    srcDoc={localSrcDoc}
                    title={game.title}
                    onLoad={() => setIframeLoaded(true)}
                    allow="cross-origin-isolated; autoplay; fullscreen; gamepad"
                    allowFullScreen
                    scrolling="no"
                    className="h-full w-full border-0"
                  />
                ) : (
                  <iframe
                    key={`${game.embedUrl}-${reloadNonce}`}
                    src={game.embedUrl}
                    title={game.title}
                    onLoad={() => setIframeLoaded(true)}
                    allow="cross-origin-isolated; autoplay; fullscreen"
                    allowFullScreen
                    scrolling="no"
                    className="h-full w-full border-0"
                  />
                )}
              </>
            ) : (
              /* Preview Screen State */
              <div className="relative h-full w-full">
                <GameArtwork
                  thumbnail={game.thumbnail}
                  fallbackImage={game.fallbackImage}
                  alt={game.title}
                  className="h-full w-full object-cover"
                />

                {/* Contrast Scrim */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A0C10] via-[#0A0C10]/65 to-[#0A0C10]/20" />

                {/* Preview Overlay Content */}
                <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-8">
                  <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-neutral-300 mb-2">
                    <span className="font-semibold text-white">{game.platform}</span>
                    {game.genre && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{game.genre}</span>
                      </>
                    )}
                    {game.year && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{game.year}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{isLocalRom ? '로컬 ROM 파일' : 'RetroGames.cc 연동'}</span>
                  </div>

                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight max-w-2xl">
                    {game.title}
                  </h2>

                  <p className="mt-2 text-xs sm:text-sm text-neutral-300 max-w-xl">
                    {game.controlsHint ||
                      '방향키로 이동하고 Z/X 키로 액션, Shift로 코인 투입, Enter로 게임을 시작합니다.'}
                  </p>

                  {resolveError && (
                    <p
                      role="alert"
                      className="mt-3 text-xs sm:text-sm font-medium text-[#FCA5A5]"
                    >
                      {resolveError}
                    </p>
                  )}

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setIframeLoaded(false);
                        onStartPlay();
                      }}
                      disabled={isResolving}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#E63946] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#D62839] disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      {isResolving ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      )}
                      <span>{isResolving ? '게임 연결 중...' : '게임 실행하기'}</span>
                    </button>

                    {isLocalRom ? (
                      <a
                        href="#upload"
                        className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#1C2029]/90 px-4 py-3 text-sm font-medium text-neutral-200 transition-colors hover:bg-[#252A36] hover:text-white whitespace-nowrap shrink-0"
                      >
                        <HardDrive className="h-4 w-4" aria-hidden="true" />
                        <span>다른 ROM 파일 올리기</span>
                      </a>
                    ) : (
                      <a
                        href={game.pageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#1C2029]/90 px-4 py-3 text-sm font-medium text-neutral-200 transition-colors hover:bg-[#252A36] hover:text-white whitespace-nowrap shrink-0"
                      >
                        <span>원본 페이지 열기</span>
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Non-blocking CRT Scanline & Vignette Overlay */}
            {scanlines && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 crt-scanlines crt-vignette opacity-60"
              />
            )}
          </div>

          {/* Monitor Control Strip */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-white/8 pt-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{game.title}</p>
              <p className="text-xs text-neutral-400">
                {game.platform}
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                {isPlaying ? '실시간 플레이 중' : '프리뷰 대기 중'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Aspect Ratio Segmented Switch */}
              <div
                role="group"
                aria-label="화면 비율"
                className="flex items-center rounded-lg bg-[#0F1115] p-1 border border-white/8"
              >
                <button
                  type="button"
                  onClick={() => setAspectMode('4:3')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    aspectMode === '4:3'
                      ? 'bg-[#252A36] text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  4:3 오리지널
                </button>
                <button
                  type="button"
                  onClick={() => setAspectMode('16:9')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    aspectMode === '16:9'
                      ? 'bg-[#252A36] text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  16:9 와이드
                </button>
              </div>

              <button
                type="button"
                onClick={() => setScanlines((v) => !v)}
                aria-pressed={scanlines}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  scanlines
                    ? 'border-white/20 bg-[#252A36] text-white'
                    : 'border-white/10 bg-[#0F1115] text-neutral-400 hover:text-white'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                <span>CRT 효과</span>
              </button>

              {!isLocalRom && (
                <button
                  type="button"
                  onClick={() => onToggleFavorite(game)}
                  aria-pressed={isFavorite}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isFavorite
                      ? 'border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#FBBF24]'
                      : 'border-white/10 bg-[#0F1115] text-neutral-400 hover:text-white'
                  }`}
                >
                  <Star
                    className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                  <span>즐겨찾기</span>
                </button>
              )}

              {isPlaying && (
                <>
                  <button
                    type="button"
                    onClick={handleReload}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0F1115] px-3 py-2 text-xs font-medium text-neutral-300 transition-colors hover:text-white cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>재시작</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleFullscreen}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0F1115] px-3 py-2 text-xs font-medium text-neutral-300 transition-colors hover:text-white cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>전체 화면</span>
                  </button>

                  <button
                    type="button"
                    onClick={onStopPlay}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E63946]/40 bg-[#E63946]/15 px-3 py-2 text-xs font-medium text-[#FCA5A5] transition-colors hover:bg-[#E63946]/25 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                    <span>프리뷰로</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
