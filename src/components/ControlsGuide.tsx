export function ControlsGuide() {
  const columns = [
    {
      title: '기본 키보드 조작법',
      items: [
        { key: '방향키 (↑ ↓ ← →)', desc: '캐릭터 이동 및 메뉴 커서 조작' },
        { key: 'Z / X / A / S', desc: '주 액션, 점프, 공격 및 보조 버튼' },
        { key: 'Enter / Shift', desc: '게임 시작(Start) 및 아케이드 코인 투입(Coin)' },
      ],
    },
    {
      title: '에뮬레이터 화면 활용',
      items: [
        { key: '화면 클릭 포커스', desc: '게임 실행 후 화면을 한 번 클릭하면 키 입력이 활성화됩니다' },
        { key: '마우스 하단 컨트롤바', desc: '에뮬레이터 내부에서 저장(Save State), 소리 조절, 키 매핑 변경 지원' },
        { key: '4:3 / 16:9 비율 전환', desc: '상단 모니터 제어바에서 오리지널 비율 또는 와이드 화면 선택' },
      ],
    },
    {
      title: 'RetroGames.cc 연동 방법',
      items: [
        { key: '실시간 검색 연동', desc: '검색 탭에서 영문 타이틀을 검색해 즉시 카트리지 선택' },
        { key: 'URL 직접 연결', desc: 'retrogames.cc 게임 상세 페이지 주소를 붙여넣어 바로 실행' },
        { key: '브라우저 즐겨찾기', desc: '별표 버튼을 눌러 자주 플레이하는 게임을 로컬에 보관' },
      ],
    },
  ];

  return (
    <section id="controls" className="py-12 px-6 border-t border-white/8 bg-[#12151B]">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <h2 className="font-display text-2xl font-bold text-white">
            플레이어 조작 및 연동 안내
          </h2>
          <p className="mt-1 text-sm text-neutral-400">
            별도의 ROM 다운로드 없이 브라우저에서 바로 즐길 수 있는 핵심 조작과 기능 안내입니다.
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
