import { useRef, useState } from 'react';
import {
  Upload,
  Play,
  HardDrive,
  FileCode2,
  Trash2,
  Cpu,
  FolderKanban,
  ImagePlus,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Database,
  Loader2,
  Download,
  FolderUp,
} from 'lucide-react';
import type { PlatformCategory, RetroGame } from '../types/game';
import { pickFallbackArt } from '../data/featuredGames';
import {
  ACCEPT_ATTRIBUTE,
  CATEGORY_LABELS,
  cleanRomTitle,
  detectRomSystem,
  formatFileSize,
} from '../utils/romDetector';
import { saveGameToIndexedDb } from '../utils/clientDatabase';
import { exportSavedGamesBundle, importSavedGamesBundle } from '../utils/hostedArchive';

interface RomUploaderBarProps {
  uploadedGames: RetroGame[];
  customThumbnails: Record<string, string>;
  activeGameId: string;
  isDbLoading: boolean;
  onUploadRomGame: (
    game: RetroGame,
    targetCategory: Exclude<PlatformCategory, 'favorites'>,
    autoPlay: boolean
  ) => void;
  onImportArchiveBundle: (
    games: RetroGame[],
    thumbnails: Record<string, string>
  ) => void;
  onSelectGame: (game: RetroGame, autoPlay: boolean) => void;
  onRemoveUploadedGame: (id: string) => void;
  onUpdateGameThumbnail: (gameId: string, newThumbnail: string | undefined) => void;
}

const CORE_OPTIONS = [
  { value: 'auto', label: '자동 감지 (확장자 기준)' },
  { value: 'nes', label: 'NES / Famicom (.nes, .fds)' },
  { value: 'snes', label: 'SNES / Super Famicom (.snes, .smc, .sfc)' },
  { value: 'segaMD', label: 'Mega Drive / Genesis (.md, .gen, .smd)' },
  { value: 'pce', label: 'PC Engine / TurboGrafx-16 (.pce)' },
  { value: 'psx', label: 'PlayStation 1 (.ps1, .bin, .iso, .pbp, .chd)' },
  { value: 'gba', label: 'Game Boy Advance (.gba)' },
  { value: 'gbc', label: 'Game Boy Color (.gbc)' },
  { value: 'gb', label: 'Game Boy (.gb)' },
  { value: 'n64', label: 'Nintendo 64 (.n64, .z64, .v64)' },
  { value: 'arcade', label: 'Arcade / MAME / NeoGeo (.zip)' },
];

const CATEGORY_OPTIONS: {
  value: Exclude<PlatformCategory, 'favorites'> | 'auto';
  label: string;
}[] = [
  { value: 'auto', label: '카테고리 자동 분류' },
  { value: 'arcade', label: '메뉴: Arcade' },
  { value: 'nes', label: '메뉴: NES' },
  { value: 'snes', label: '메뉴: SNES' },
  { value: 'genesis', label: '메뉴: Genesis' },
  { value: 'gba', label: '메뉴: GBA' },
  { value: 'gb', label: '메뉴: GB' },
  { value: 'gbc', label: '메뉴: GBC' },
  { value: 'n64', label: '메뉴: N64' },
  { value: 'psx', label: '메뉴: PlayStation' },
  { value: 'popular', label: '메뉴: GemBrother홈' },
];

export function RomUploaderBar({
  uploadedGames,
  customThumbnails,
  activeGameId,
  isDbLoading,
  onUploadRomGame,
  onImportArchiveBundle,
  onSelectGame,
  onRemoveUploadedGame,
  onUpdateGameThumbnail,
}: RomUploaderBarProps) {
  const archiveImportRef = useRef<HTMLInputElement | null>(null);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const biosInputRef = useRef<HTMLInputElement | null>(null);
  const screenshotInputRef = useRef<HTMLInputElement | null>(null);
  const targetGameForShotRef = useRef<RetroGame | null>(null);

  const [selectedCore, setSelectedCore] = useState<string>('auto');
  const [selectedCategory, setSelectedCategory] = useState<
    Exclude<PlatformCategory, 'favorites'> | 'auto'
  >('auto');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isSavingToDb, setIsSavingToDb] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [ps1Bios, setPs1Bios] = useState<{
    name: string;
    url: string;
    file: File;
  } | null>(null);

  const processFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    setIsSavingToDb(true);
    setStatusMessage(null);

    let lastCreated: RetroGame | null = null;
    let lastCategory: Exclude<PlatformCategory, 'favorites'> = 'nes';
    let savedCount = 0;

    try {
      for (let idx = 0; idx < files.length; idx++) {
        const file = files[idx];
        const detected = detectRomSystem(file.name, selectedCore, selectedCategory);
        const title = cleanRomTitle(file.name) || file.name;
        const gameId = `db-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`;
        const fallbackImage = pickFallbackArt(detected.platformLabel, title);
        const pageUrl = `db://${encodeURIComponent(file.name)}#${gameId}`;
        const shouldAutoPlay = idx === files.length - 1;
        const createdAt = new Date().toISOString();

        let serverRomUrl: string | undefined;
        let serverBiosUrl: string | undefined;

        // 1. Try syncing raw binary ROM to backend server DB (if backend API is active)
        try {
          const serverRes = await fetch('/api/db/games/upload-binary', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/octet-stream',
              'x-game-id': encodeURIComponent(gameId),
              'x-game-title': encodeURIComponent(title),
              'x-game-platform': encodeURIComponent(detected.platformLabel),
              'x-game-category': encodeURIComponent(detected.category),
              'x-game-genre': encodeURIComponent('DB 저장 ROM'),
              'x-page-url': encodeURIComponent(pageUrl),
              'x-fallback-image': encodeURIComponent(fallbackImage),
              'x-controls-hint': encodeURIComponent(detected.controlsHint || ''),
              'x-game-core': encodeURIComponent(detected.core),
              'x-file-name': encodeURIComponent(file.name),
            },
            body: file,
          });

          if (serverRes.ok) {
            const data = await serverRes.json();
            serverRomUrl = data?.game?.localRom?.romUrl;
            serverBiosUrl = data?.game?.localRom?.biosUrl;
          }
        } catch {
          // Server endpoint may not exist in static hosting; IndexedDB below still persists everything
        }

        // 2. Always persist full ROM binary + metadata in browser IndexedDB
        const baseGame: RetroGame = {
          id: gameId,
          title,
          platform: detected.platformLabel,
          category: detected.category,
          genre: 'DB 저장 ROM',
          pageUrl,
          fallbackImage,
          controlsHint: detected.controlsHint,
          createdAt,
          localRom: {
            blobUrl: serverRomUrl || '',
            core: detected.core,
            fileName: file.name,
            fileSize: file.size,
            biosUrl: serverBiosUrl,
            isPersistedInDb: true,
          },
        };

        try {
          const persistedGame = await saveGameToIndexedDb({
            game: baseGame,
            romBlob: file,
            biosBlob: detected.core === 'psx' && ps1Bios ? ps1Bios.file : undefined,
            serverRomUrl,
            serverBiosUrl,
          });

          onUploadRomGame(persistedGame, detected.category, shouldAutoPlay);
          lastCreated = persistedGame;
          lastCategory = detected.category;
          savedCount += 1;
        } catch {
          // Ultimate fallback if IndexedDB itself is blocked (e.g. strict private browsing)
          const blobUrl = URL.createObjectURL(file);
          const fallbackGame: RetroGame = {
            ...baseGame,
            localRom: {
              ...baseGame.localRom!,
              blobUrl,
              biosUrl: detected.core === 'psx' && ps1Bios ? ps1Bios.url : undefined,
              isPersistedInDb: Boolean(serverRomUrl),
            },
          };
          onUploadRomGame(fallbackGame, detected.category, shouldAutoPlay);
          lastCreated = fallbackGame;
          lastCategory = detected.category;
          if (serverRomUrl) savedCount += 1;
        }
      }

      if (lastCreated) {
        const catLabel = CATEGORY_LABELS[lastCategory] || lastCategory;
        if (savedCount > 0) {
          setStatusMessage({
            type: 'success',
            text:
              files.length === 1
                ? `'${lastCreated.title}' 게임이 데이터베이스에 저장되었으며 [${catLabel}] 메뉴에 등록되었습니다.`
                : `${files.length}개의 게임이 데이터베이스에 저장되었으며 '${lastCreated.title}' 게임이 실행됩니다.`,
          });
        } else {
          setStatusMessage({
            type: 'error',
            text: '브라우저 저장소(IndexedDB)가 차단되어 현재 세션에서만 임시 실행됩니다.',
          });
        }
      }
    } finally {
      setIsSavingToDb(false);
    }
  };

  const handleExportArchive = async () => {
    if (uploadedGames.length === 0 || isExporting) return;
    setIsExporting(true);
    try {
      await exportSavedGamesBundle(uploadedGames, customThumbnails);
      setStatusMessage({
        type: 'success',
        text: `저장된 ROM 게임 ${uploadedGames.length}개와 스크린샷이 아카이브 파일(.json)로 내보내졌습니다.`,
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: '아카이브 내보내기 중 오류가 발생했습니다.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportArchiveFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsSavingToDb(true);
    try {
      const imported = await importSavedGamesBundle(file);
      onImportArchiveBundle(imported.games, imported.customThumbnails);
      setStatusMessage({
        type: 'success',
        text: `아카이브에서 ${imported.games.length}개의 게임과 스크린샷을 데이터베이스로 복원했습니다.`,
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: '아카이브 파일을 불러오는 데 실패했습니다. 올바른 백업 파일인지 확인해 주세요.',
      });
    } finally {
      setIsSavingToDb(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    void processFiles(e.target.files);
    e.target.value = '';
  };

  const handleBiosChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (ps1Bios?.url) {
      URL.revokeObjectURL(ps1Bios.url);
    }
    const url = URL.createObjectURL(file);
    setPs1Bios({ name: file.name, url, file });
    setStatusMessage({
      type: 'success',
      text: `PS1 BIOS 파일(${file.name})이 준비되었습니다. 이후 추가하는 PS1 게임과 함께 데이터베이스에 저장됩니다.`,
    });
  };

  const triggerScreenshotUpload = (game: RetroGame) => {
    targetGameForShotRef.current = game;
    screenshotInputRef.current?.click();
  };

  const handleScreenshotFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const target = targetGameForShotRef.current;
    e.target.value = '';
    if (!file || !target) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateGameThumbnail(target.id, reader.result);
        setStatusMessage({
          type: 'success',
          text: `'${target.title}'의 스크린샷이 데이터베이스에 저장되었습니다.`,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    void processFiles(e.dataTransfer.files);
  };

  const supportedBadges = [
    '.nes',
    '.snes / .smc / .sfc',
    '.md / .gen',
    '.pce',
    '.ps1 / .bin / .iso / .pbp / .chd',
    '.gba / .gbc / .gb',
    '.n64',
    '.zip (Arcade)',
  ];

  return (
    <section id="upload" className="py-8 px-6 border-t border-white/8 bg-[#12151B]">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300 mb-2">
              <Database className="h-3 w-3" aria-hidden="true" />
              <span>홈페이지 데이터베이스 자동 영구 저장</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
              레트로 게임 ROM 업로드 &amp; 데이터베이스 저장
            </h2>
            <p className="mt-1 text-sm text-neutral-400">
              <span className="text-neutral-200 font-medium">.nes, .snes, .md, .pce, .ps1</span> 등 게임 파일을 올리면 데이터베이스에 영구 저장되어 새로고침 후에도 유지됩니다.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
            <label htmlFor="rom-category-select" className="sr-only">
              추가할 카테고리 메뉴 선택
            </label>
            <div className="relative flex items-center">
              <FolderKanban
                className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-neutral-400"
                aria-hidden="true"
              />
              <select
                id="rom-category-select"
                value={selectedCategory}
                onChange={(e) =>
                  setSelectedCategory(
                    e.target.value as Exclude<PlatformCategory, 'favorites'> | 'auto'
                  )
                }
                className="rounded-lg border border-white/12 bg-[#0F1115] py-2 pl-8 pr-3 text-xs font-medium text-neutral-200 focus:border-[#E63946] focus:outline-none cursor-pointer"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <label htmlFor="rom-core-select" className="sr-only">
              에뮬레이터 기종 선택
            </label>
            <div className="relative flex items-center">
              <Cpu
                className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-neutral-400"
                aria-hidden="true"
              />
              <select
                id="rom-core-select"
                value={selectedCore}
                onChange={(e) => setSelectedCore(e.target.value)}
                className="rounded-lg border border-white/12 bg-[#0F1115] py-2 pl-8 pr-3 text-xs font-medium text-neutral-200 focus:border-[#E63946] focus:outline-none cursor-pointer"
              >
                {CORE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Drag & Drop Upload Zone */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`relative rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-all ${
            isDragging
              ? 'border-[#E63946] bg-[#E63946]/10'
              : 'border-white/15 bg-[#0F1115] hover:border-white/30'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={ACCEPT_ATTRIBUTE}
            onChange={handleFileChange}
            className="hidden"
          />
          <input
            ref={biosInputRef}
            type="file"
            accept=".bin,.rom"
            onChange={handleBiosChange}
            className="hidden"
          />
          <input
            ref={screenshotInputRef}
            type="file"
            accept="image/*"
            onChange={handleScreenshotFileChange}
            className="hidden"
          />

          <div className="mx-auto flex max-w-xl flex-col items-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#171A22] border border-white/10 text-[#E63946]">
              {isSavingToDb ? (
                <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-6 w-6" aria-hidden="true" />
              )}
            </div>

            <p className="text-base font-semibold text-white">
              {isSavingToDb
                ? '게임을 데이터베이스에 저장하고 있습니다...'
                : '여기에 게임 ROM 파일을 드래그하여 놓거나 버튼을 눌러 선택하세요'}
            </p>
            <p className="mt-1 text-xs text-neutral-400">
              저장된 게임과 수정한 스크린샷은 데이터베이스에 영구 보관되어 새로고침하거나 다시 접속해도 바로 실행됩니다.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={isSavingToDb}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#E63946] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#D62839] disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                {isSavingToDb ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{isSavingToDb ? 'DB 저장 중...' : 'ROM 파일 선택 및 DB 저장'}</span>
              </button>

              <button
                type="button"
                onClick={() => biosInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-[#171A22] px-4 py-3 text-xs font-medium text-neutral-300 transition-colors hover:border-white/25 hover:text-white cursor-pointer whitespace-nowrap"
                title="PlayStation 1 호환성 향상을 위해 scph5501.bin / scph1001.bin 등의 BIOS 파일을 선택할 수 있습니다."
              >
                <HardDrive className="h-3.5 w-3.5 text-neutral-400" aria-hidden="true" />
                <span>
                  {ps1Bios ? `PS1 BIOS: ${ps1Bios.name}` : 'PS1 BIOS 추가 (선택사항)'}
                </span>
              </button>

              <input
                ref={archiveImportRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportArchiveFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => archiveImportRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-[#171A22] px-4 py-3 text-xs font-medium text-neutral-300 transition-colors hover:border-white/25 hover:text-white cursor-pointer whitespace-nowrap"
                title="내보낸 ROM 아카이브 파일을 불러와 데이터베이스에 일괄 등록합니다."
              >
                <FolderUp className="h-3.5 w-3.5 text-neutral-400" aria-hidden="true" />
                <span>DB 백업 불러오기</span>
              </button>

              {uploadedGames.length > 0 && (
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleExportArchive}
                  className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-200 transition-colors hover:bg-emerald-500/20 cursor-pointer whitespace-nowrap"
                  title="저장된 모든 ROM 파일과 스크린샷을 하나의 아카이브 파일로 백업합니다."
                >
                  <Download className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span>{isExporting ? '내보내는 중...' : '저장된 게임 백업 내보내기'}</span>
                </button>
              )}
            </div>

            {/* Supported Extensions */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5">
              {supportedBadges.map((badge) => (
                <span
                  key={badge}
                  className="rounded-md border border-white/8 bg-[#171A22] px-2.5 py-1 font-mono-tabular text-[11px] text-neutral-300"
                >
                  {badge}
                </span>
              ))}
            </div>
          </div>
        </div>

        {statusMessage && (
          <div
            role="status"
            className={`mt-4 flex items-center gap-2 rounded-lg border px-4 py-2.5 text-xs sm:text-sm ${
              statusMessage.type === 'success'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                : 'border-[#E63946]/30 bg-[#E63946]/10 text-[#FCA5A5]'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-[#FCA5A5]" aria-hidden="true" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Persisted Database Game List */}
        {isDbLoading ? (
          <div className="mt-6 flex items-center gap-2 text-xs text-neutral-400">
            <Loader2 className="h-4 w-4 animate-spin text-[#E63946]" aria-hidden="true" />
            <span>데이터베이스에서 저장된 게임 목록을 불러오는 중입니다...</span>
          </div>
        ) : uploadedGames.length > 0 ? (
          <div className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-white">
                  데이터베이스에 저장된 내 게임{' '}
                  <span className="font-mono-tabular text-neutral-400">
                    ({uploadedGames.length})
                  </span>
                </h3>
              </div>
              <span className="text-xs text-neutral-500">
                새로고침 후에도 유지되며 각 기종 카테고리에서 바로 실행할 수 있습니다
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {uploadedGames.map((game) => {
                const isCurrent = game.id === activeGameId;
                const catName =
                  game.category && game.category !== 'favorites'
                    ? CATEGORY_LABELS[game.category]
                    : game.platform;
                return (
                  <div
                    key={game.id}
                    className={`flex items-center justify-between gap-2.5 rounded-xl border p-3.5 transition-colors ${
                      isCurrent
                        ? 'border-[#E63946]/70 bg-[#1B1F29]'
                        : 'border-white/8 bg-[#171A22] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {game.thumbnail ? (
                        <img
                          src={game.thumbnail}
                          alt={game.title}
                          className="h-10 w-12 shrink-0 rounded-lg object-cover border border-white/10 bg-[#0F1115]"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0F1115] border border-white/10 text-neutral-300">
                          <FileCode2 className="h-5 w-5 text-[#E63946]" aria-hidden="true" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                          {game.title}
                        </p>
                        <p className="truncate text-xs text-neutral-400">
                          <span className="text-emerald-300 font-medium">DB</span> ·{' '}
                          <span className="text-[#FCA5A5] font-medium">[{catName}]</span>{' '}
                          {game.platform}
                          {game.localRom
                            ? ` · ${formatFileSize(game.localRom.fileSize)}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => triggerScreenshotUpload(game)}
                        title="스크린샷 이미지 변경 (DB 저장)"
                        aria-label={`${game.title} 스크린샷 변경`}
                        className="rounded-lg border border-white/10 bg-[#0F1115] p-1.5 text-neutral-300 hover:border-white/25 hover:text-white transition-colors cursor-pointer"
                      >
                        <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      {game.thumbnail && (
                        <button
                          type="button"
                          onClick={() => onUpdateGameThumbnail(game.id, undefined)}
                          title="스크린샷 초기화"
                          aria-label={`${game.title} 스크린샷 초기화`}
                          className="rounded-lg border border-white/10 bg-[#0F1115] p-1.5 text-neutral-400 hover:text-white transition-colors cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectGame(game, true)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#E63946] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#D62839] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                        <span>플레이</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveUploadedGame(game.id)}
                        title="데이터베이스에서 삭제"
                        aria-label={`${game.title} 데이터베이스에서 삭제`}
                        className="rounded-lg border border-white/10 bg-[#0F1115] p-1.5 text-neutral-400 hover:text-white transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
