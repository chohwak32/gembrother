import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const RETRO_ORIGIN = 'https://www.retrogames.cc';

interface ParsedGameItem {
  id: string;
  title: string;
  platform: string;
  pageUrl: string;
  embedUrl?: string;
  thumbnail?: string;
}

const CATEGORY_PATHS: Record<string, string> = {
  popular: '/',
  arcade: '/arcade-games',
  nes: '/nes-games',
  snes: '/snes-games',
  genesis: '/genesis-games',
  gba: '/gameboyadvance-games',
  gb: '/gameboy-games',
  gbc: '/gameboycolor-games',
  n64: '/n64-games',
  psx: '/psx-games',
};

const PLATFORM_BY_SLUG: Record<string, string> = {
  'arcade-games': 'Arcade',
  'nes-games': 'NES',
  'snes-games': 'SNES',
  'genesis-games': 'Genesis',
  'gameboyadvance-games': 'GBA',
  'n64-games': 'N64',
  'psx-games': 'PlayStation',
  'gameboy-games': 'Game Boy',
  'gameboycolor-games': 'Game Boy Color',
  'mastersystem-games': 'Master System',
  'gamegear-games': 'Game Gear',
  'fds-games': 'FDS',
  'segacd-games': 'Sega CD',
  'wonderswan-games': 'WonderSwan',
  'turbografx16-games': 'TurboGrafx-16',
};

const cache = new Map<string, { timestamp: number; data: ParsedGameItem[]; hasMore?: boolean }>();
const CACHE_TTL_MS = 10 * 60 * 1000;

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

function inferPlatformFromUrl(pageUrl: string): string {
  try {
    const u = new URL(pageUrl);
    const firstSeg = u.pathname.split('/').filter(Boolean)[0] || '';
    return PLATFORM_BY_SLUG[firstSeg] || 'Retro';
  } catch {
    return 'Retro';
  }
}

function isAllowedRetroPageUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.hostname !== 'www.retrogames.cc' && parsed.hostname !== 'retrogames.cc') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function parseGameCardsFromHtml(html: string, limit = 40): ParsedGameItem[] {
  const chunks = html.split('class="post-thumb');
  const seen = new Set<string>();
  const results: ParsedGameItem[] = [];

  for (let i = 1; i < chunks.length && results.length < limit; i++) {
    const block = chunks[i].slice(0, 2200);
    const hrefMatch = block.match(/href="(https?:\/\/(?:www\.)?retrogames\.cc\/[^"]+\.html)"/i);
    if (!hrefMatch) continue;

    const pageUrl = hrefMatch[1].replace(/^http:/, 'https:');
    if (seen.has(pageUrl)) continue;
    seen.add(pageUrl);

    const posterMatch =
      block.match(/data-poster="([^"]+)"/i) ||
      block.match(/data-src="([^"]+)"/i) ||
      block.match(/<img[^>]+src="([^"]+)"/i);
    const titleMatch =
      block.match(/title="([^"]+)"/i) ||
      block.match(/alt="([^"]+)"/i);
    const platformMatch = block.match(/<h6>([^<]+)<\/h6>/i);

    const rawTitle = titleMatch ? decodeHtmlEntities(titleMatch[1]) : 'Retro Game';
    const rawPlatform = platformMatch
      ? decodeHtmlEntities(platformMatch[1])
      : inferPlatformFromUrl(pageUrl);

    const thumbnail = posterMatch ? posterMatch[1].replace(/^http:/, 'https:') : undefined;
    const slugId = pageUrl.split('/').pop()?.replace(/\.html$/i, '') || `game-${i}`;

    results.push({
      id: slugId,
      title: rawTitle,
      platform: rawPlatform,
      pageUrl,
      thumbnail,
    });
  }

  return results;
}

async function fetchRetroHtml(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`RetroGames.cc responded with HTTP ${response.status}`);
  }
  return await response.text();
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/retrogames/catalog', async (req: Request, res: Response) => {
    const categoryKey = String(req.query.category || 'popular').toLowerCase();
    const pageNum = Math.max(1, Math.min(50, Number(req.query.page) || 1));
    const basePath = CATEGORY_PATHS[categoryKey] || '/';
    const targetPath =
      basePath === '/' || pageNum === 1 ? basePath : `${basePath}/page/${pageNum}.html`;
    const cacheKey = `catalog:${categoryKey}:${pageNum}`;
    const cached = cache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      res.json({
        category: categoryKey,
        page: pageNum,
        hasMore: Boolean(cached.hasMore),
        games: cached.data,
        cached: true,
      });
      return;
    }

    try {
      const html = await fetchRetroHtml(`${RETRO_ORIGIN}${targetPath}`);
      const games = parseGameCardsFromHtml(html, 40);
      const hasMore =
        basePath !== '/' && html.includes(`${basePath}/page/${pageNum + 1}.html`);
      cache.set(cacheKey, { timestamp: Date.now(), data: games, hasMore });
      res.json({ category: categoryKey, page: pageNum, hasMore, games, cached: false });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load catalog';
      res.status(502).json({ error: message, games: [], hasMore: false });
    }
  });

  app.get('/api/retrogames/search', async (req: Request, res: Response) => {
    const query = String(req.query.q || '').trim();
    if (!query || query.length > 80) {
      res.status(400).json({ error: '검색어를 1~80자 이내로 입력해 주세요.', games: [] });
      return;
    }

    const cacheKey = `search:${query.toLowerCase()}`;
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      res.json({ query, games: cached.data, cached: true });
      return;
    }

    try {
      const targetUrl = `${RETRO_ORIGIN}/search?q=${encodeURIComponent(query)}`;
      const html = await fetchRetroHtml(targetUrl);
      const games = parseGameCardsFromHtml(html, 20);
      cache.set(cacheKey, { timestamp: Date.now(), data: games });
      res.json({ query, games, cached: false });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Search failed';
      res.status(502).json({ error: message, games: [] });
    }
  });

  app.get('/api/retrogames/resolve', async (req: Request, res: Response) => {
    const rawUrl = String(req.query.url || '').trim();
    const parsedUrl = isAllowedRetroPageUrl(rawUrl);

    if (!parsedUrl) {
      res.status(400).json({
        error: 'https://www.retrogames.cc/ 도메인의 올바른 게임 URL을 입력해 주세요.',
      });
      return;
    }

    const normalizedUrl = `https://www.retrogames.cc${parsedUrl.pathname}${parsedUrl.search}`;

    // Direct /embed/ URL provided
    if (parsedUrl.pathname.startsWith('/embed/')) {
      const slug = parsedUrl.pathname.replace(/^\/embed\//, '').replace(/\.html$/i, '');
      const cleanTitle = decodeHtmlEntities(
        slug.replace(/^\d+-/, '').replace(/-/g, ' ')
      );
      res.json({
        id: slug,
        title: cleanTitle || 'RetroGames.cc Embedded Game',
        platform: 'Retro',
        pageUrl: normalizedUrl,
        embedUrl: normalizedUrl,
      });
      return;
    }

    try {
      const html = await fetchRetroHtml(normalizedUrl);
      const embedMatch = html.match(
        /(?:https?:)?(\/\/(?:www\.)?retrogames\.cc\/embed\/[^"'\s<>]+\.html)/i
      );

      if (!embedMatch) {
        res.status(404).json({
          error: '해당 페이지에서 실행 가능한 임베드 게임 프레임을 찾지 못했습니다. 개별 게임 상세 페이지 URL인지 확인해 주세요.',
        });
        return;
      }

      const embedUrl = `https:${embedMatch[1]}`;
      const ogTitleMatch = html.match(/<meta property="og:title" content="([^"]+)"/i);
      const ogImageMatch = html.match(/<meta property="og:image" content="([^"]+)"/i);

      let title = ogTitleMatch ? decodeHtmlEntities(ogTitleMatch[1]) : 'Retro Game';
      title = title
        .replace(/^Play\s+/i, '')
        .replace(/\s+Online in your browser\s*-\s*RetroGames\.cc$/i, '')
        .trim();

      const platform = inferPlatformFromUrl(normalizedUrl);
      const thumbnail = ogImageMatch ? ogImageMatch[1].replace(/^http:/, 'https:') : undefined;
      const slugId = parsedUrl.pathname.split('/').pop()?.replace(/\.html$/i, '') || 'custom-game';

      res.json({
        id: slugId,
        title,
        platform,
        pageUrl: normalizedUrl,
        embedUrl,
        thumbnail,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to resolve game';
      res.status(502).json({ error: `게임 연결 실패: ${message}` });
    }
  });

  app.get('/api/retrogames/thumb', async (req: Request, res: Response) => {
    const rawUrl = String(req.query.url || '').trim();
    try {
      const parsed = new URL(rawUrl);
      const allowedHosts = ['i.987967.xyz', 'www.retrogames.cc', 'retrogames.cc'];
      if (!allowedHosts.includes(parsed.hostname)) {
        res.status(403).end();
        return;
      }
      const upstream = await fetch(parsed.toString(), {
        headers: { Referer: 'https://www.retrogames.cc/' },
        signal: AbortSignal.timeout(6000),
      });
      if (!upstream.ok) {
        res.status(404).end();
        return;
      }
      const contentType = upstream.headers.get('content-type') || 'image/png';
      const buffer = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(buffer);
    } catch {
      res.status(404).end();
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RetroDeck Arcade server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
