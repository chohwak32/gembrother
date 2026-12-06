import { useRef, useState } from 'react';
import {
  Upload,
  Play,
  HardDrive,
  FileCode2,
  Trash2,
  Cpu,
  FolderKanban,
  AlertCircle,
  CheckCircle2,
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

interface RomUploaderBarProps {
  uploadedGames: RetroGame[];
  activeGameId: string;
  onUploadRomGame: (
    game: RetroGame,
    targetCategory: Exclude<PlatformCategory, 'favorites'>,
    autoPlay: boolean
  ) => void;
  onSelectGame: (game: RetroGame, autoPlay: boolean) => void;
  onRemoveUploadedGame: (id: string) => void;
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
  { value: 'popular', label: '메뉴: RetroGames 홈' },
];

export function RomUploaderBar({
  uploadedGames,
  activeGameId,
  onUploadRomGame,
  onSelectGame,
  onRemoveUploadedGame,
}: RomUploaderBarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const biosInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedCore, setSelectedCore] = useState<string>('auto');
  const [selectedCategory, setSelectedCategory] = useState<
    Exclude<PlatformCategory, 'favorites'> | 'auto'
  >('auto');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [ps1Bios, setPs1Bios] = useState<{ name: string; url: string } | null>(null);

  const processFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    let lastCreated: RetroGame | null = null;
    let lastCategory: Exclude<PlatformCategory, 'favorites'> = 'nes';

    files.forEach((file, idx) => {
      const detected = detectRomSystem(file.name, selectedCore, selectedCategory);
      const blobUrl = URL.createObjectURL(file);
      const title = cleanRomTitle(file.name) || file.name;

      const newGame: RetroGame = {
        id: `local-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        title,
        platform: detected.platformLabel,
        category: detected.category,
        genre: '로컬 ROM',
        pageUrl: `local://${encodeURIComponent(file.name)}#${idx}`,
        fallbackImage: pickFallbackArt(detected.platformLabel, title),
        controlsHint: detected.controlsHint,
        localRom: {
          blobUrl,
          core: detected.core,
          fileName: file.name,
          fileSize: file.size,
          biosUrl: detected.core === 'psx' && ps1Bios ? ps1Bios.url : undefined,
        },
      };

      // 여러 파일을 한 번에 올렸을 때는 마지막 파일을 자동 실행
      const shouldAutoPlay = idx === files.length - 1;
      onUploadRomGame(newGame, detected.category, shouldAutoPlay);
      lastCreated = newGame;
      lastCategory = detected.category;
    });

    if (lastCreated) {
      const target = lastCreated as RetroGame;
      const catLabel = CATEGORY_LABELS[lastCategory] || lastCategory;
      setStatusMessage({
        type: 'success',
        text:
          files.length === 1
            ? `'${target.title}' 파일이 [${catLabel}] 메뉴에 추가되어 바로 실행됩니다.`
            : `${files.length}개의 ROM 파일이 각 기종 메뉴에 추가되었으며 '${target.title}' 게임이 실행됩니다.`,
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    processFiles(e.target.files);
    e.target.value = '';
  };

  const handleBiosChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (ps1Bios?.url) {
      URL.revokeObjectURL(ps1Bios.url);
    }
    const url = URL.createObjectURL(file);
    setPs1Bios({ name: file.name, url });
    setStatusMessage({
      type: 'success',
      text: `PS1 BIOS 파일(${file.name})이 등록되었습니다. 이후 실행되는 PS1 게임에 자동 적용됩니다.`,
    });
    e.target.value = '';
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
    processFiles(e.dataTransfer.files);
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
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
              레트로 게임 ROM 파일 업로드 &amp; 카테고리 추가
            </h2>
            <p className="mt-1 text-sm text-neutral-400">
              <span className="text-neutral-200 font-medium">.nes, .snes, .md, .pce, .ps1</span> 등 게임 파일을 올리면 해당 기종 메뉴와 카테고리에 추가되어 언제든 실행할 수 있습니다.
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

          <div className="mx-auto flex max-w-xl flex-col items-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#171A22] border border-white/10 text-[#E63946]">
              <Upload className="h-6 w-6" aria-hidden="true" />
            </div>

            <p className="text-base font-semibold text-white">
              여기에 게임 ROM 파일을 드래그하여 놓거나 버튼을 눌러 선택하세요
            </p>
            <p className="mt-1 text-xs text-neutral-400">
              업로드한 게임은 아래 카트리지 라이브러리의 기종별 메뉴에 자동 추가되며 브라우저에서 바로 실행됩니다.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#E63946] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#D62839] cursor-pointer whitespace-nowrap"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>ROM 파일 선택하기</span>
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

        {/* Uploaded ROM Session List */}
        {uploadedGames.length > 0 && (
          <div className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-white">
                카테고리에 추가된 내 게임{' '}
                <span className="font-mono-tabular text-neutral-400">
                  ({uploadedGames.length})
                </span>
              </h3>
              <span className="text-xs text-neutral-500">
                각 기종 메뉴에서도 바로 실행할 수 있습니다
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
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                      isCurrent
                        ? 'border-[#E63946]/70 bg-[#1B1F29]'
                        : 'border-white/8 bg-[#171A22] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0F1115] border border-white/10 text-neutral-300">
                        <FileCode2 className="h-5 w-5 text-[#E63946]" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                          {game.title}
                        </p>
                        <p className="truncate text-xs text-neutral-400">
                          <span className="text-[#FCA5A5] font-medium">[{catName}]</span>{' '}
                          {game.platform}
                          {game.localRom
                            ? ` · ${formatFileSize(game.localRom.fileSize)}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSelectGame(game, true)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#E63946] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#D62839] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                        <span>플레이</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveUploadedGame(game.id)}
                        aria-label={`${game.title} 목록에서 제거`}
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
        )}
      </div>
    </section>
  );
}
