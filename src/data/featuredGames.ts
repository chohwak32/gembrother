import type { PlatformCategory, RetroGame } from '../types/game';

export const MONITOR_STANDBY_IMAGE =
  '/src/assets/images/retro_arcade_monitor_1796386284005.jpg';

export const FALLBACK_ARTWORK = {
  action: '/src/assets/images/retro_action_scene_1796386284911.jpg',
  fighter: '/src/assets/images/retro_fighter_dojo_1796386287048.jpg',
  platform: '/src/assets/images/retro_platform_hills_1796386287953.jpg',
  space: '/src/assets/images/retro_space_arcade_1796386287090.jpg',
  monitor: MONITOR_STANDBY_IMAGE,
};

export function pickFallbackArt(platform: string, title = ''): string {
  const lower = `${platform} ${title}`.toLowerCase();
  if (
    lower.includes('fighter') ||
    lower.includes('capcom') ||
    lower.includes('tekken') ||
    lower.includes('kof') ||
    lower.includes('smash') ||
    lower.includes('jojo') ||
    lower.includes('samurai') ||
    lower.includes('duel')
  ) {
    return FALLBACK_ARTWORK.fighter;
  }
  if (
    lower.includes('sonic') ||
    lower.includes('mario') ||
    lower.includes('bomberman') ||
    lower.includes('zelda') ||
    lower.includes('kirby') ||
    lower.includes('bubble') ||
    lower.includes('tetris')
  ) {
    return FALLBACK_ARTWORK.platform;
  }
  if (
    lower.includes('pac-man') ||
    lower.includes('galaga') ||
    lower.includes('space') ||
    lower.includes('star') ||
    lower.includes('1941') ||
    lower.includes('aero') ||
    lower.includes('wings')
  ) {
    return FALLBACK_ARTWORK.space;
  }
  return FALLBACK_ARTWORK.action;
}

export function mapPlatformToCategory(platform: string): Exclude<PlatformCategory, 'favorites'> {
  const p = platform.toLowerCase();
  if (p.includes('arcade') || p.includes('mame') || p.includes('neogeo')) return 'arcade';
  if (p.includes('snes') || p.includes('super')) return 'snes';
  if (p.includes('nes') || p.includes('famicom')) return 'nes';
  if (p.includes('genesis') || p.includes('mega drive')) return 'genesis';
  if (p.includes('gba') || p.includes('advance')) return 'gba';
  if (p.includes('gbc') || p.includes('color')) return 'gbc';
  if (p.includes('game boy') || p === 'gb') return 'gb';
  if (p.includes('n64') || p.includes('64')) return 'n64';
  if (p.includes('playstation') || p.includes('psx') || p.includes('ps1')) return 'psx';
  return 'arcade';
}

export const FEATURED_GAMES: RetroGame[] = [
  {
    id: '9157-metal-slug-super-vehicle-001',
    title: 'Metal Slug - Super Vehicle-001',
    platform: 'Arcade',
    category: 'arcade',
    genre: 'Run & Gun',
    year: '1996',
    pageUrl: 'https://www.retrogames.cc/arcade-games/metal-slug-super-vehicle-001.html',
    embedUrl: 'https://www.retrogames.cc/embed/9157-metal-slug-super-vehicle-001.html',
    thumbnail: 'https://i.987967.xyz/previews/mslug.png',
    fallbackImage: FALLBACK_ARTWORK.action,
    controlsHint: '방향키 이동 · Z/X 사격·점프 · Shift 코인 · Enter 시작',
  },
  {
    id: '8037-cadillacs-dinosaurs',
    title: 'Cadillacs & Dinosaurs (캐딜락 & 디노사우루스)',
    platform: 'Arcade',
    category: 'arcade',
    genre: "Beat 'em Up",
    year: '1993',
    pageUrl: 'https://www.retrogames.cc/arcade-games/cadillacs-dinosaurs-930201-etc.html',
    embedUrl: 'https://www.retrogames.cc/embed/8037-cadillacs-dinosaurs-930201-etc.html',
    thumbnail: 'https://i.987967.xyz/previews/dino.png',
    fallbackImage: FALLBACK_ARTWORK.action,
    controlsHint: '방향키 이동 · Z 공격 · X 점프 · Shift 코인 · Enter 시작',
  },
  {
    id: '10364-kof-98',
    title: "The King of Fighters '98 (KOF 98)",
    platform: 'Arcade',
    category: 'arcade',
    genre: '2D Fighting',
    year: '1998',
    pageUrl:
      'https://www.retrogames.cc/arcade-games/the-king-of-fighters-98-anniversary-edition-eght-hack-hack.html',
    embedUrl:
      'https://www.retrogames.cc/embed/10364-the-king-of-fighters-98-anniversary-edition-eght-hack-hack.html',
    thumbnail: 'https://i.987967.xyz/previews/kof98ae.png',
    fallbackImage: FALLBACK_ARTWORK.fighter,
    controlsHint: '방향키 이동 · Z/X/A/S 약·강 공격 · Shift 코인 · Enter 시작',
  },
  {
    id: '10383-kof-2002',
    title: 'The King of Fighters 2002 (KOF 2002)',
    platform: 'Arcade',
    category: 'arcade',
    genre: '2D Fighting',
    year: '2002',
    pageUrl:
      'https://www.retrogames.cc/arcade-games/the-king-of-fighters-2002-bootleg-bootleg.html',
    embedUrl:
      'https://www.retrogames.cc/embed/10383-the-king-of-fighters-2002-bootleg-bootleg.html',
    thumbnail: 'https://i.987967.xyz/previews/kof2002b.png',
    fallbackImage: FALLBACK_ARTWORK.fighter,
    controlsHint: '방향키 이동 · Z/X/A/S 공격 · Shift 코인 · Enter 시작',
  },
  {
    id: '9123-marvel-vs-capcom',
    title: 'Marvel vs Capcom: Clash of Super Heroes',
    platform: 'Arcade',
    category: 'arcade',
    genre: '2D Fighting',
    year: '1998',
    pageUrl:
      'https://www.retrogames.cc/arcade-games/marvel-vs-capcom-clash-of-super-heroes-980123-usa.html',
    embedUrl:
      'https://www.retrogames.cc/embed/9123-marvel-vs-capcom-clash-of-super-heroes-980123-usa.html',
    thumbnail: 'https://i.987967.xyz/previews/mvscu.png',
    fallbackImage: FALLBACK_ARTWORK.fighter,
    controlsHint: '방향키 이동 · Z/X/A/S 공격 · Shift 코인 · Enter 시작',
  },
  {
    id: '8805-hyper-street-fighter-2',
    title: 'Hyper Street Fighter 2: The Anniversary Edition',
    platform: 'Arcade',
    category: 'arcade',
    genre: '2D Fighting',
    year: '2003',
    pageUrl:
      'https://www.retrogames.cc/arcade-games/hyper-street-fighter-2:-the-anniversary-edition-031222-japan.html',
    embedUrl:
      'https://www.retrogames.cc/embed/8805-hyper-street-fighter-2%3A-the-anniversary-edition-031222-japan.html',
    thumbnail: 'https://i.987967.xyz/previews/hsf2j.png',
    fallbackImage: FALLBACK_ARTWORK.fighter,
    controlsHint: '방향키 이동 · Z/X/A/S 펀치·킥 · Shift 코인 · Enter 시작',
  },
  {
    id: '40238-tekken-3',
    title: 'Tekken 3 (철권 3)',
    platform: 'PlayStation',
    category: 'psx',
    genre: '3D Fighting',
    year: '1998',
    pageUrl: 'https://www.retrogames.cc/psx-games/tekken-3.html',
    embedUrl: 'https://www.retrogames.cc/embed/40238-tekken-3.html',
    thumbnail:
      'https://i.987967.xyz/screenshot/72/2018/09/04/40238_0ae25ae7f0f2fdd2ff1546d5c92cc5dabe06095c.png',
    fallbackImage: FALLBACK_ARTWORK.fighter,
    controlsHint: '방향키 이동 · Z/X/A/S 펀치·킥 · Enter 시작',
  },
  {
    id: '42046-sonic-classic-heroes',
    title: 'Sonic Classic Heroes',
    platform: 'Genesis',
    category: 'genesis',
    genre: 'Platformer',
    year: '1994',
    pageUrl: 'https://www.retrogames.cc/genesis-games/sonic-classic-heroes.html',
    embedUrl: 'https://www.retrogames.cc/embed/42046-sonic-classic-heroes.html',
    thumbnail:
      'https://i.987967.xyz/screenshot/47/2020/11/27/42046_d54bf187465730456726325ebbe53759b4772496.png',
    fallbackImage: FALLBACK_ARTWORK.platform,
    controlsHint: '방향키 이동 · Z/X 스핀·점프 · Enter 일시정지',
  },
  {
    id: '17236-sonic-the-hedgehog-2',
    title: 'Sonic the Hedgehog 2',
    platform: 'Genesis',
    category: 'genesis',
    genre: 'Platformer',
    year: '1992',
    pageUrl: 'https://www.retrogames.cc/genesis-games/sonic-the-hedgehog-2-world-rev-a.html',
    embedUrl: 'https://www.retrogames.cc/embed/17236-sonic-the-hedgehog-2-world-rev-a.html',
    thumbnail:
      'https://i.987967.xyz/screenshot/47/d/17236_b4a87780cb8e26771c3a4f20505e80605fd272ea.png',
    fallbackImage: FALLBACK_ARTWORK.platform,
    controlsHint: '방향키 이동 · Z/X 점프 · Enter 시작',
  },
  {
    id: '29209-sonic-knuckles-3',
    title: 'Sonic & Knuckles + Sonic the Hedgehog 3',
    platform: 'Genesis',
    category: 'genesis',
    genre: 'Platformer',
    year: '1994',
    pageUrl:
      'https://www.retrogames.cc/genesis-games/sonic-knuckles-sonic-the-hedgehog-3-world.html',
    embedUrl:
      'https://www.retrogames.cc/embed/29209-sonic-knuckles-sonic-the-hedgehog-3-world.html',
    thumbnail:
      'https://i.987967.xyz/screenshot/47/t/29209_0e3475eb006699a6378ccb3f4440ab9489f0df0a.png',
    fallbackImage: FALLBACK_ARTWORK.platform,
    controlsHint: '방향키 이동 · Z/X 점프 · Enter 시작',
  },
  {
    id: '32117-super-smash-bros-usa',
    title: 'Super Smash Bros. (대난투 스매시 브라더스)',
    platform: 'N64',
    category: 'n64',
    genre: 'Arena Brawler',
    year: '1999',
    pageUrl: 'https://www.retrogames.cc/n64-games/super-smash-bros-usa.html',
    embedUrl: 'https://www.retrogames.cc/embed/32117-super-smash-bros-usa.html',
    thumbnail:
      'https://i.987967.xyz/screenshot/61/h/32117_e5dd24e3e7994fb4ba6d4c59cc39928df1cb6e0d.png',
    fallbackImage: FALLBACK_ARTWORK.fighter,
    controlsHint: '방향키 이동 · Z/X 공격·필살기 · Enter 시작',
  },
  {
    id: '8496-final-fight',
    title: 'Final Fight (파이널 파이트)',
    platform: 'Arcade',
    category: 'arcade',
    genre: "Beat 'em Up",
    year: '1989',
    pageUrl: 'https://www.retrogames.cc/arcade-games/final-fight-900112-japan.html',
    embedUrl: 'https://www.retrogames.cc/embed/8496-final-fight-900112-japan.html',
    thumbnail: 'https://i.987967.xyz/previews/ffightj1.png',
    fallbackImage: FALLBACK_ARTWORK.action,
    controlsHint: '방향키 이동 · Z 공격 · X 점프 · Shift 코인 · Enter 시작',
  },
  {
    id: '8011-bubble-bobble',
    title: 'Bubble Bobble (보글보글)',
    platform: 'Arcade',
    category: 'arcade',
    genre: 'Platform Arcade',
    year: '1986',
    pageUrl: 'https://www.retrogames.cc/arcade-games/bubble-bobble.html',
    embedUrl: 'https://www.retrogames.cc/embed/8011-bubble-bobble.html',
    thumbnail: 'https://i.987967.xyz/previews/bublbobl.png',
    fallbackImage: FALLBACK_ARTWORK.platform,
    controlsHint: '방향키 이동 · Z 거품 발사 · X 점프 · Shift 코인 · Enter 시작',
  },
  {
    id: '9293-neo-bomberman',
    title: 'Neo Bomberman (네오 봄버맨)',
    platform: 'Arcade',
    category: 'arcade',
    genre: 'Arcade Puzzle',
    year: '1997',
    pageUrl: 'https://www.retrogames.cc/arcade-games/neo-bomberman.html',
    embedUrl: 'https://www.retrogames.cc/embed/9293-neo-bomberman.html',
    thumbnail: 'https://i.987967.xyz/previews/neobombe.png',
    fallbackImage: FALLBACK_ARTWORK.platform,
    controlsHint: '방향키 이동 · Z 폭탄 설치 · X 특수 · Shift 코인 · Enter 시작',
  },
  {
    id: '19846-super-bomberman-4',
    title: 'Super Bomberman 4 (English)',
    platform: 'SNES',
    category: 'snes',
    genre: 'Arcade Puzzle',
    year: '1996',
    pageUrl:
      'https://www.retrogames.cc/snes-games/super-bomberman-4-english-translated.html',
    embedUrl:
      'https://www.retrogames.cc/embed/19846-super-bomberman-4-english-translated.html',
    fallbackImage: FALLBACK_ARTWORK.platform,
    controlsHint: '방향키 이동 · Z 폭탄 설치 · X 특수 기능 · Enter 시작',
  },
  {
    id: '7702-aero-fighters-2',
    title: 'Aero Fighters 2 / Sonic Wings 2 (소닉 윙즈 2)',
    platform: 'Arcade',
    category: 'arcade',
    genre: 'Vertical Shooter',
    year: '1994',
    pageUrl: 'https://www.retrogames.cc/arcade-games/aero-fighters-2-sonic-wings-2.html',
    embedUrl: 'https://www.retrogames.cc/embed/7702-aero-fighters-2-sonic-wings-2.html',
    thumbnail: 'https://i.987967.xyz/previews/sonicwi2.png',
    fallbackImage: FALLBACK_ARTWORK.space,
    controlsHint: '방향키 비행 · Z 샷 · X 폭탄 · Shift 코인 · Enter 시작',
  },
  {
    id: '7648-1941-counter-attack',
    title: '1941 - Counter Attack',
    platform: 'Arcade',
    category: 'arcade',
    genre: 'Vertical Shooter',
    year: '1990',
    pageUrl: 'https://www.retrogames.cc/arcade-games/1941-counter-attack-900227-usa.html',
    embedUrl: 'https://www.retrogames.cc/embed/7648-1941-counter-attack-900227-usa.html',
    thumbnail: 'https://i.987967.xyz/previews/1941u.png',
    fallbackImage: FALLBACK_ARTWORK.space,
    controlsHint: '방향키 비행 · Z 샷 · X 루프 · Shift 코인 · Enter 시작',
  },
  {
    id: '8488-fighters-swords',
    title: 'Fighters Swords (사무라이 쇼다운 III 한글판)',
    platform: 'Arcade',
    category: 'arcade',
    genre: 'Weapon Fighting',
    year: '1995',
    pageUrl:
      'https://www.retrogames.cc/arcade-games/fighters-swords-korean-release-of-samurai-shodown-iii.html',
    embedUrl:
      'https://www.retrogames.cc/embed/8488-fighters-swords-korean-release-of-samurai-shodown-iii.html',
    thumbnail: 'https://i.987967.xyz/previews/fswords.png',
    fallbackImage: FALLBACK_ARTWORK.fighter,
    controlsHint: '방향키 이동 · Z/X/A/S 검격·발차기 · Shift 코인 · Enter 시작',
  },
  {
    id: '8843-jojos-bizarre-adventure',
    title: "JoJo's Bizarre Adventure: Heritage for the Future",
    platform: 'Arcade',
    category: 'arcade',
    genre: '2D Fighting',
    year: '1999',
    pageUrl:
      'https://www.retrogames.cc/arcade-games/jojos-bizarre-adventure:-heritage-for-the-future-jojo-no-kimyou-na-bouken:-mirai-e-no-isan-japan-990927-no-cd.html',
    embedUrl:
      'https://www.retrogames.cc/embed/8843-jojos-bizarre-adventure%3A-heritage-for-the-future-jojo-no-kimyou-na-bouken%3A-mirai-e-no-isan-japan-990927-no-cd.html',
    thumbnail:
      'https://i.987967.xyz/screenshot/19/2020/12/28/8843_660ca881b33a86ab9b3c21b5de5fbdcabaeca0cc.png',
    fallbackImage: FALLBACK_ARTWORK.fighter,
    controlsHint: '방향키 이동 · Z/X/A 공격 · S 스탠드 · Shift 코인 · Enter 시작',
  },
  {
    id: '9137-mega-man-power-battle',
    title: 'Mega Man: The Power Battle (록맨 아케이드)',
    platform: 'Arcade',
    category: 'arcade',
    genre: 'Action Boss Rush',
    year: '1995',
    pageUrl:
      'https://www.retrogames.cc/arcade-games/mega-man-the-power-battle-951006-asia.html',
    embedUrl:
      'https://www.retrogames.cc/embed/9137-mega-man-the-power-battle-951006-asia.html',
    thumbnail: 'https://i.987967.xyz/previews/megamana.png',
    fallbackImage: FALLBACK_ARTWORK.action,
    controlsHint: '방향키 이동 · Z 버스터 · X 점프 · Shift 코인 · Enter 시작',
  },
  {
    id: '8134-contra',
    title: 'Contra (콘트라 아케이드)',
    platform: 'Arcade',
    category: 'arcade',
    genre: 'Run & Gun',
    year: '1987',
    pageUrl: 'https://www.retrogames.cc/arcade-games/contra-bootleg-bootleg.html',
    embedUrl: 'https://www.retrogames.cc/embed/8134-contra-bootleg-bootleg.html',
    thumbnail: 'https://i.987967.xyz/previews/contrab.png',
    fallbackImage: FALLBACK_ARTWORK.action,
    controlsHint: '방향키 이동 · Z 사격 · X 점프 · Shift 코인 · Enter 시작',
  },
  {
    id: '10148-super-contra',
    title: 'Super Contra (슈퍼 콘트라)',
    platform: 'Arcade',
    category: 'arcade',
    genre: 'Run & Gun',
    year: '1988',
    pageUrl: 'https://www.retrogames.cc/arcade-games/super-contra.html',
    embedUrl: 'https://www.retrogames.cc/embed/10148-super-contra.html',
    fallbackImage: FALLBACK_ARTWORK.action,
    controlsHint: '방향키 이동 · Z 사격 · X 점프 · Shift 코인 · Enter 시작',
  },
  {
    id: '8324-double-dragon',
    title: 'Double Dragon (더블 드래곤)',
    platform: 'Arcade',
    category: 'arcade',
    genre: "Beat 'em Up",
    year: '1987',
    pageUrl:
      'https://www.retrogames.cc/arcade-games/double-dragon-bootleg-with-hd6309-bootleg.html',
    embedUrl:
      'https://www.retrogames.cc/embed/8324-double-dragon-bootleg-with-hd6309-bootleg.html',
    thumbnail: 'https://i.987967.xyz/previews/ddragonb.png',
    fallbackImage: FALLBACK_ARTWORK.action,
    controlsHint: '방향키 이동 · Z/X 공격 · A 점프 · Shift 코인 · Enter 시작',
  },
  {
    id: '8508-final-tetris',
    title: 'Final Tetris (테트리스)',
    platform: 'Arcade',
    category: 'arcade',
    genre: 'Puzzle',
    year: '1993',
    pageUrl: 'https://www.retrogames.cc/arcade-games/final-tetris.html',
    embedUrl: 'https://www.retrogames.cc/embed/8508-final-tetris.html',
    thumbnail: 'https://i.987967.xyz/previews/finalttr.png',
    fallbackImage: FALLBACK_ARTWORK.platform,
    controlsHint: '방향키 블록 이동 · Z/X 블록 회전 · Shift 코인 · Enter 시작',
  },
  {
    id: '16882-battle-city-japan',
    title: 'Battle City (탱크 배틀)',
    platform: 'NES',
    category: 'nes',
    genre: 'Action Shooter',
    year: '1985',
    pageUrl: 'https://www.retrogames.cc/nes-games/battle-city-japan.html',
    embedUrl: 'https://www.retrogames.cc/embed/16882-battle-city-japan.html',
    fallbackImage: FALLBACK_ARTWORK.action,
    controlsHint: '방향키 조종 · Z/X 포탄 발사 · Enter 게임 시작',
  },
  {
    id: '17740-castlevania-iii',
    title: "Castlevania III - Dracula's Curse",
    platform: 'NES',
    category: 'nes',
    genre: 'Action Platformer',
    year: '1989',
    pageUrl:
      'https://www.retrogames.cc/nes-games/castlevania-iii-dracula-s-curse-usa-graphic-hack-by-dragonsbrethren-v1-0-uncensored-edition.html',
    embedUrl:
      'https://www.retrogames.cc/embed/17740-castlevania-iii-dracula-s-curse-usa-graphic-hack-by-dragonsbrethren-v1-0-uncensored-edition.html',
    thumbnail:
      'https://i.987967.xyz/screenshot/55/s/17740_9ec724066fef30ba68280bb181f1a59e58c52acb.png',
    fallbackImage: FALLBACK_ARTWORK.action,
    controlsHint: '방향키 이동 · Z 채찍 공격 · X 점프 · Enter 시작',
  },
  {
    id: '16812-streets-of-rage-3',
    title: 'Streets of Rage 3 (베어 너클 3)',
    platform: 'Genesis',
    category: 'genesis',
    genre: "Beat 'em Up",
    year: '1994',
    pageUrl: 'https://www.retrogames.cc/genesis-games/streets-of-rage-3-usa.html',
    embedUrl: 'https://www.retrogames.cc/embed/16812-streets-of-rage-3-usa.html',
    thumbnail:
      'https://i.987967.xyz/screenshot/47/o/16812_0e06d481ac1b581d828610fd29503280e821f9d5.png',
    fallbackImage: FALLBACK_ARTWORK.action,
    controlsHint: '방향키 이동 · Z/X 공격·점프 · A 필살기 · Enter 시작',
  },
  {
    id: '28096-dragon-ball-z-k',
    title: 'Dragon Ball Z - Supersonic Warriors (한글판)',
    platform: 'GBA',
    category: 'gba',
    genre: '2D Fighting',
    year: '2004',
    pageUrl:
      'https://www.retrogames.cc/gameboyadvance-games/dragon-ball-z-supersonic-warriors-k-projectg.html',
    embedUrl:
      'https://www.retrogames.cc/embed/28096-dragon-ball-z-supersonic-warriors-k-projectg.html',
    thumbnail:
      'https://i.987967.xyz/screenshot/43/p/28096_d70b68d8b7a577c6d795db8277ce1202caa31fde.png',
    fallbackImage: FALLBACK_ARTWORK.fighter,
    controlsHint: '방향키 비행·이동 · Z/X 격투·기탄 · Enter 시작',
  },
  {
    id: '23881-top-gear-usa',
    title: 'Top Gear (탑 기어 레이싱)',
    platform: 'SNES',
    category: 'snes',
    genre: 'Arcade Racing',
    year: '1992',
    pageUrl: 'https://www.retrogames.cc/snes-games/top-gear-usa.html',
    embedUrl: 'https://www.retrogames.cc/embed/23881-top-gear-usa.html',
    thumbnail:
      'https://i.987967.xyz/screenshot/79/b/23881_2ee092593fc532584b30e9f49a69eec38f301c86.png',
    fallbackImage: FALLBACK_ARTWORK.action,
    controlsHint: '좌우 핸들 · Z 가속 · X 니트로 부스트 · Enter 시작',
  },
  {
    id: '9406-pac-man-midway-1',
    title: 'Pac-Man (팩맨)',
    platform: 'Arcade',
    category: 'arcade',
    genre: 'Maze Arcade',
    year: '1980',
    pageUrl: 'https://www.retrogames.cc/arcade-games/pac-man-midway-1.html',
    embedUrl: 'https://www.retrogames.cc/embed/9406-pac-man-midway-1.html',
    fallbackImage: FALLBACK_ARTWORK.space,
    controlsHint: '방향키 이동 · Shift 코인 투입 · Enter 1P/2P 시작',
  },
  {
    id: '10042-street-fighter-ii-champion-edition',
    title: "Street Fighter II' - Champion Edition",
    platform: 'Arcade',
    category: 'arcade',
    genre: '2D Fighting',
    year: '1992',
    pageUrl:
      'https://www.retrogames.cc/arcade-games/street-fighter-ii-champion-edition-yyc-bootleg-set-2-920313-etc-bootleg.html',
    embedUrl:
      'https://www.retrogames.cc/embed/10042-street-fighter-ii-champion-edition-yyc-bootleg-set-2-920313-etc-bootleg.html',
    thumbnail: 'https://i.987967.xyz/previews/sf2yyc2.png',
    fallbackImage: FALLBACK_ARTWORK.fighter,
    controlsHint: '방향키 이동 · Z/X/A/S 펀치·킥 · Shift 코인 · Enter 시작',
  },
  {
    id: '17217-kirbys-pinball-land',
    title: "Kirby's Pinball Land (커비 핀볼)",
    platform: 'Game Boy',
    category: 'gb',
    genre: 'Arcade Pinball',
    year: '1993',
    pageUrl: 'https://www.retrogames.cc/gameboy-games/kirby-s-pinball-land-usa-europe.html',
    embedUrl: 'https://www.retrogames.cc/embed/17217-kirby-s-pinball-land-usa-europe.html',
    thumbnail:
      'https://i.987967.xyz/screenshot/42/c/17217_5ca7f5d22d3eec438dc9a3c38aeb96586fadda08.png',
    fallbackImage: FALLBACK_ARTWORK.platform,
    controlsHint: '좌우 플리퍼 조작 · Z/X 발사 · Enter 시작',
  },
];
