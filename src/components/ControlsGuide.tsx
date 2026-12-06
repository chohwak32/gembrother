export function ControlsGuide() {
  const columns = [
    {
      title: '기본 키보드 조작법',
      items: [
        { key: '방향키 (↑ ↓ ← →)', desc: '캐릭터 이동 및 메뉴 커서 조작' },
        { key: 'Z / X / A / S', desc: '주 액션, 점프, 공격 및 보조 버튼' },
        { key: 'Enter / Shift', desc: '게임 시작(Start) 및 Select / 코인 투입' },
      ],
    },
    {
      title: '로컬 ROM 파일 업로드 실행',
      items: [
        {
          key: '지원 확장자 자동 인식',
          desc: '.nes, .snes(.smc/.sfc), .md(.gen), .pce, .ps1(.bin/.iso/.pbp), .gba, .n64, .zip 지원',
        },
        {
          key: '브라우저 내 즉시 구동',
          desc: '업로드한 파일은 서버에 저장되지 않고 브라우저 메모리에서 바로 실행됩니다',
        },
        {
          key: '세이브 & 키 매핑',
          desc: '게임 화면 하단 툴바에서 상태 저장(Save/Load State) 및 게임패드·키 설정 가능',
        },
      ],
    },
    {
      title: '화면 및 라이브러리 활용',
      items: [
        {
          key: '4:3 / 16:9 화면 비율',
          desc: '상단 모니터 제어바에서 오리지널 비율 또는 와이드 화면 및 CRT 스캔라인 전환',
        },
        {
          key: '기본 카트리지 라이브러리',
          desc: '하단 카트리지 목록에서 엄선된 클래식 게임도 원클릭으로 바로 실행 가능',
        },
        {
          key: '브라우저 즐겨찾기',
          desc: '별표 버튼을 눌러 자주 플레이하는 게임을 로컬에 보관',
        },
      ],
    },
  ];

  return (
    <section id="controls" className="py-12 px-6 border-t border-white/8 bg-[#12151B]">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <h2 className="font-display text-2xl font-bold text-white">
            플레이어 조작 및 파일 실행 안내
          </h2>
          <p className="mt-1 text-sm text-neutral-400">
            보유 중인 레트로 ROM 파일을 업로드해 실행하거나 내장된 클래식 타이틀을 바로 즐길 수 있습니다.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {columns.map((col) => (
            <div
              key={col.title}
              className="rounded-xl border border-white/8 bg-[#171A22] p-6"
            >
              <h3 className="font-display text-base font-semibold text-white mb-4">
                {col.title}
              </h3>
              <dl className="space-y-4">
                {col.items.map((item) => (
                  <div key={item.key}>
                    <dt className="font-mono-tabular text-xs font-semibold text-[#F3F4F6]">
                      {item.key}
                    </dt>
                    <dd className="mt-1 text-sm text-neutral-400 leading-relaxed">
                      {item.desc}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
