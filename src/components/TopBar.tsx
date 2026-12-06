export function TopBar() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-[#0F1115]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
        <a
          href="#player"
          className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E63946]"
        >
          GemBrother
        </a>

        <nav
          aria-label="주요 탐색"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-400"
        >
          <a
            href="#player"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            중앙 플레이어
          </a>
          <a
            href="#upload"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 text-neutral-200"
          >
            게임 파일 업로드
          </a>
          <a
            href="#catalog"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            게임 라이브러리
          </a>
          <a
            href="#controls"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            조작 가이드
          </a>
        </nav>
      </div>
    </header>
  );
}
