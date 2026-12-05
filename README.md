# GemBrother – 멀티 플랫폼 개인 ROM 보관함

기존 GemBrother 프로젝트에 브라우저 개인 ROM 보관함을 포함한 버전입니다.

## 지원 ROM 형식

- `.nes` – Nintendo Entertainment System (NES)
- `.gb` – Nintendo Game Boy
- `.gba` – Nintendo Game Boy Advance
- `.sfc` – Super Nintendo Entertainment System (SNES)
- `.md` – Sega Mega Drive / Genesis

파일은 브라우저 IndexedDB에 저장되며 서버로 업로드되지 않습니다. 개인 보관함의 “게임 정보 직접 입력”에서 게임 이름과 플랫폼을 지정하고 ROM 파일을 선택해 메뉴에 추가할 수도 있습니다. 같은 브라우저와 사이트 저장공간에서 다시 사용할 수 있습니다. 브라우저 데이터 삭제 또는 다른 기기에서는 ROM을 다시 추가해야 합니다.

## 실행

```bash
npm install
npm run dev
```

## 에뮬레이터

개인 ROM 플레이어는 EmulatorJS를 별도 iframe으로 실행합니다. 최초 게임 실행 시 `https://cdn.emulatorjs.org/stable/data/`에서 에뮬레이터 런타임 및 해당 플랫폼 코어를 불러오므로 인터넷 연결이 필요합니다.

확장자별 코어 매핑은 다음과 같습니다.

| 확장자 | EmulatorJS 코어 | 플랫폼 |
|---|---|---|
| `.nes` | `nes` | Nintendo NES |
| `.gb` | `gb` | Game Boy |
| `.gba` | `gba` | Game Boy Advance |
| `.sfc` | `snes` | Super Nintendo |
| `.smc` | `snes` | Super Nintendo (대체 확장자) |
| `.md` | `segaMD` | Sega Mega Drive |
| `.gen` | `segaMD` | Sega Mega Drive (대체 확장자) |

ROM은 사용 권한이 있는 파일만 이용해 주세요. 일부 게임 또는 덤프는 추가 BIOS, 특수 하드웨어 지원 또는 특정 코어 설정이 필요할 수 있습니다.


## PC에 ROM 파일로 저장하기

개인 ROM 보관함은 웹사이트의 IndexedDB(브라우저 저장소)에 ROM을 보관합니다. 이는 PC의 일반 파일 폴더에 자동 저장하는 기능과는 다릅니다.

보관함의 저장된 게임 목록에서 각 게임 오른쪽에 있는 다운로드(아래쪽 화살표) 버튼을 누르면 원본 ROM 파일을 PC로 다운로드합니다. 브라우저 설정에 따라 기본 다운로드 폴더에 저장되거나 저장 위치를 묻는 창이 표시됩니다.

브라우저 저장소는 사이트 데이터 삭제, 브라우저 프로필 변경, 다른 PC 사용 시 사라지거나 공유되지 않을 수 있습니다. 중요한 ROM은 다운로드 버튼으로 PC에도 별도 백업해 주세요. 웹페이지는 보안상 사용자 동의 없이 임의의 PC 폴더에 파일을 조용히 저장할 수 없습니다.
