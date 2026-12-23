import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Fixed allowlist of Yahoo Finance tickers (never accept arbitrary URLs or symbols from clients)
const ALLOWED_SYMBOLS = {
  btc: 'BTC-USD',
  gld: 'GLD',
  spx: '^SP500TR',
  vix: '^VIX',
  dxy: 'DX-Y.NYB',
} as const;

type AssetKey = keyof typeof ALLOWED_SYMBOLS;

interface MarketRow {
  date: string;
  btc: number;
  gld: number;
  spx: number;
  vix: number | null;
  dxy: number | null;
}

interface CacheEntry {
  expiresAt: number;
  payload: {
    source: string;
    fetchedAt: string;
    start: string;
    end: string;
    count: number;
    latestDate: string | null;
    rows: MarketRow[];
  };
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const cache = new Map<string, CacheEntry>();

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(val: string): boolean {
  if (!ISO_DATE_RE.test(val)) return false;
  const d = new Date(`${val}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === val;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

interface YahooChartResponse {
  chart?: {
    result?: Array<{
      timestamp?: number[];
      indicators?: {
        quote?: Array<{ close?: Array<number | null> }>;
        adjclose?: Array<{ adjclose?: Array<number | null> }>;
      };
    }>;
    error?: { description?: string } | null;
  };
}

async function fetchSymbolSeries(symbol: string, period1: number, period2: number): Promise<Map<string, number>> {
  const hosts = ['query2.finance.yahoo.com', 'query1.finance.yahoo.com'];
  let lastError: Error | null = null;

  for (const host of hosts) {
    const url = new URL(`https://${host}/v8/finance/chart/${encodeURIComponent(symbol)}`);
    url.searchParams.set('period1', String(period1));
    url.searchParams.set('period2', String(period2));
    url.searchParams.set('interval', '1d');
    url.searchParams.set('includeAdjustedClose', 'true');

    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; NorthbridgeTerminal/1.0)',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        lastError = new Error(`${symbol} returned HTTP ${response.status} from ${host}`);
        continue;
      }

      const data = (await response.json()) as YahooChartResponse;
      const result = data.chart?.result?.[0];
      const timestamps = result?.timestamp;
      if (!timestamps || timestamps.length === 0) {
        throw new Error(data.chart?.error?.description || `No historical data returned for ${symbol}`);
      }

      const adjCloses = result?.indicators?.adjclose?.[0]?.adjclose;
      const closes = result?.indicators?.quote?.[0]?.close;
      const series = new Map<string, number>();

      for (let i = 0; i < timestamps.length; i += 1) {
        const rawAdj = adjCloses?.[i];
        const rawClose = closes?.[i];
        const price = typeof rawAdj === 'number' && Number.isFinite(rawAdj)
          ? rawAdj
          : typeof rawClose === 'number' && Number.isFinite(rawClose)
            ? rawClose
            : null;
        if (price !== null && price > 0) {
          const date = new Date(timestamps[i] * 1000).toISOString().slice(0, 10);
          series.set(date, Number(price.toFixed(4)));
        }
      }
      return series;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  throw lastError ?? new Error(`Failed to fetch ${symbol}`);
}

function findNearestPriorOrEqual(map: Map<string, number>, sortedDates: string[], target: string): number | null {
  const exact = map.get(target);
  if (exact !== undefined) return exact;
  // Binary search for latest date <= target
  let lo = 0;
  let hi = sortedDates.length - 1;
  let best = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (sortedDates[mid] <= target) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  if (best === -1) return null;
  return map.get(sortedDates[best]) ?? null;
}

const app = express();
app.disable('x-powered-by');

app.get('/api/market-data', async (req, res) => {
  const today = getTodayIso();
  const startParam = typeof req.query.start === 'string' ? req.query.start.trim() : '2018-01-01';
  const endParam = typeof req.query.end === 'string' ? req.query.end.trim() : today;

  if (!isValidIsoDate(startParam) || !isValidIsoDate(endParam)) {
    res.status(400).json({ error: 'Invalid date format. Expected YYYY-MM-DD.' });
    return;
  }

  const start = startParam < '2018-01-01' ? '2018-01-01' : startParam;
  const end = endParam > today ? today : endParam;

  if (start > end) {
    res.status(400).json({ error: 'Start date must be on or before end date.' });
    return;
  }

  const cacheKey = `${start}:${end}`;
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.json(cached.payload);
    return;
  }

  try {
    // Pad period1 back 5 days to ensure weekend/holiday carry-forward on the first trading day
    const period1 = Math.floor(new Date(`${start}T00:00:00Z`).getTime() / 1000) - 5 * 86400;
    const period2 = Math.floor(new Date(`${end}T23:59:59Z`).getTime() / 1000) + 86400;

    const entries = await Promise.all(
      (Object.entries(ALLOWED_SYMBOLS) as Array<[AssetKey, string]>).map(async ([key, symbol]) => {
        const series = await fetchSymbolSeries(symbol, period1, period2);
        return [key, series] as const;
      })
    );

    const seriesMap = Object.fromEntries(entries) as Record<AssetKey, Map<string, number>>;
    const btcDates = Array.from(seriesMap.btc.keys()).sort();
    const gldDates = Array.from(seriesMap.gld.keys()).sort();
    const vixDates = Array.from(seriesMap.vix.keys()).sort();
    const dxyDates = Array.from(seriesMap.dxy.keys()).sort();

    // Align to US equity trading calendar (^SP500TR dates)
    const spxDates = Array.from(seriesMap.spx.keys())
      .filter((d) => d >= start && d <= end)
      .sort();

    const rows: MarketRow[] = [];
    for (const date of spxDates) {
      const spx = seriesMap.spx.get(date);
      const btc = findNearestPriorOrEqual(seriesMap.btc, btcDates, date);
      const gld = findNearestPriorOrEqual(seriesMap.gld, gldDates, date);
      if (spx === undefined || btc === null || gld === null) continue;
      rows.push({
        date,
        btc,
        gld,
        spx,
        vix: findNearestPriorOrEqual(seriesMap.vix, vixDates, date),
        dxy: findNearestPriorOrEqual(seriesMap.dxy, dxyDates, date),
      });
    }

    const payload = {
      source: 'Yahoo Finance (BTC-USD, GLD, ^SP500TR, ^VIX, DX-Y.NYB)',
      fetchedAt: new Date().toISOString(),
      start,
      end,
      count: rows.length,
      latestDate: rows.length > 0 ? rows[rows.length - 1].date : null,
      rows,
    };

    if (cache.size > 24) {
      cache.clear();
    }
    cache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });

    res.json(payload);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to reach market data provider.';
    res.status(502).json({ error: `Market data download failed: ${message}` });
  }
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Northbridge terminal server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
