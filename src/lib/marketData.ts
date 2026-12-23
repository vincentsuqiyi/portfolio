import type { DataSplitConfig } from '../data/terminalData';

export interface LiveMarketRow {
  date: string;
  btc: number;
  gld: number;
  spx: number;
  vix: number | null;
  dxy: number | null;
}

export interface LiveDataset {
  source: string;
  fetchedAt: string;
  start: string;
  end: string;
  count: number;
  latestDate: string;
  rows: LiveMarketRow[];
}

export interface WindowStats {
  nDays: number;
  rhoSpx: number;
  rhoGld: number;
  betaSpx: number;
  r2Spx: number;
  crashDays: number;
  crashBtcAvg: number;
  crashGldAvg: number;
  crashSpxAvg: number;
}

export interface LiveChartPoint {
  date: string;
  iso: string;
  btc: number;
  gld: number;
  sp500: number;
  corrGld: number;
  corrSp: number;
}

export interface LiveAnalytics {
  all: WindowStats;
  train: WindowStats;
  test: WindowStats;
  chartPoints: LiveChartPoint[];
  latestRow: LiveMarketRow;
}

const LIVE_STORAGE_KEY = 'northbridge_live_market_v1';

export function loadLiveDataset(): LiveDataset | null {
  try {
    const raw = window.localStorage.getItem(LIVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LiveDataset>;
    if (
      !Array.isArray(parsed.rows) ||
      parsed.rows.length < 20 ||
      typeof parsed.latestDate !== 'string'
    ) {
      return null;
    }
    return parsed as LiveDataset;
  } catch {
    return null;
  }
}

export function saveLiveDataset(dataset: LiveDataset): void {
  try {
    window.localStorage.setItem(LIVE_STORAGE_KEY, JSON.stringify(dataset));
  } catch {
    // Ignore quota errors in restricted browser storage
  }
}

export function clearLiveDataset(): void {
  try {
    window.localStorage.removeItem(LIVE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function fetchMarketData(startIso: string, endIso: string): Promise<LiveDataset> {
  const url = `/api/market-data?start=${encodeURIComponent(startIso)}&end=${encodeURIComponent(endIso)}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    throw new Error(`Unexpected response from server (HTTP ${res.status}).`);
  }

  if (!res.ok) {
    const errMsg =
      payload && typeof payload === 'object' && 'error' in payload && typeof (payload as { error: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : `Download failed (HTTP ${res.status}).`;
    throw new Error(errMsg);
  }

  const data = payload as Partial<LiveDataset>;
  if (!Array.isArray(data.rows) || data.rows.length === 0 || !data.latestDate) {
    throw new Error('No market rows returned for that date range.');
  }
  return data as LiveDataset;
}

interface ReturnRow {
  date: string;
  rBtc: number;
  rGld: number;
  rSpx: number;
}

function pearson(xs: number[], ys: number[]): number {
  const n = xs.length;
  if (n < 3) return 0;
  let mx = 0;
  let my = 0;
  for (let i = 0; i < n; i += 1) {
    mx += xs[i];
    my += ys[i];
  }
  mx /= n;
  my /= n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i += 1) {
    const a = xs[i] - mx;
    const b = ys[i] - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }
  const denom = Math.sqrt(dx * dy);
  return denom === 0 ? 0 : num / denom;
}

function olsBeta(xs: number[], ys: number[]): number {
  const n = xs.length;
  if (n < 3) return 0;
  let mx = 0;
  let my = 0;
  for (let i = 0; i < n; i += 1) {
    mx += xs[i];
    my += ys[i];
  }
  mx /= n;
  my /= n;
  let cov = 0;
  let varX = 0;
  for (let i = 0; i < n; i += 1) {
    const a = xs[i] - mx;
    cov += a * (ys[i] - my);
    varX += a * a;
  }
  return varX === 0 ? 0 : cov / varX;
}

function computeWindowStats(returns: ReturnRow[]): WindowStats {
  const n = returns.length;
  if (n < 5) {
    return {
      nDays: n,
      rhoSpx: 0,
      rhoGld: 0,
      betaSpx: 0,
      r2Spx: 0,
      crashDays: 0,
      crashBtcAvg: 0,
      crashGldAvg: 0,
      crashSpxAvg: 0,
    };
  }
  const rBtc = returns.map((r) => r.rBtc);
  const rGld = returns.map((r) => r.rGld);
  const rSpx = returns.map((r) => r.rSpx);

  const rhoSpx = pearson(rBtc, rSpx);
  const rhoGld = pearson(rBtc, rGld);
  const betaSpx = olsBeta(rSpx, rBtc);

  // Worst 5% S&P 500 days inside this window
  const sortedBySpx = [...returns].sort((a, b) => a.rSpx - b.rSpx);
  const crashCount = Math.max(1, Math.floor(n * 0.05));
  const crashes = sortedBySpx.slice(0, crashCount);
  const avg = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);

  return {
    nDays: n,
    rhoSpx,
    rhoGld,
    betaSpx,
    r2Spx: rhoSpx * rhoSpx,
    crashDays: crashes.length,
    crashBtcAvg: avg(crashes.map((c) => c.rBtc)) * 100,
    crashGldAvg: avg(crashes.map((c) => c.rGld)) * 100,
    crashSpxAvg: avg(crashes.map((c) => c.rSpx)) * 100,
  };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function fmtMonthYear(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function computeLiveAnalytics(dataset: LiveDataset, split: DataSplitConfig): LiveAnalytics {
  const rows = dataset.rows;
  const returns: ReturnRow[] = [];
  for (let i = 1; i < rows.length; i += 1) {
    const prev = rows[i - 1];
    const curr = rows[i];
    if (prev.btc <= 0 || prev.gld <= 0 || prev.spx <= 0) continue;
    returns.push({
      date: curr.date,
      rBtc: curr.btc / prev.btc - 1,
      rGld: curr.gld / prev.gld - 1,
      rSpx: curr.spx / prev.spx - 1,
    });
  }

  const trainReturns = returns.filter((r) => r.date >= split.trainStart && r.date <= split.trainEnd);
  const testReturns = returns.filter((r) => r.date >= split.testStart && r.date <= split.testEnd);

  // Build ~45 evenly spaced points for Overview Growth of $1 + rolling 90-day correlations
  const base = rows[0];
  const targetPoints = 48;
  const step = Math.max(1, Math.floor((rows.length - 1) / (targetPoints - 1)));
  const indices: number[] = [];
  for (let i = 0; i < rows.length; i += step) {
    indices.push(i);
  }
  if (indices[indices.length - 1] !== rows.length - 1) {
    indices.push(rows.length - 1);
  }

  const chartPoints: LiveChartPoint[] = indices.map((idx) => {
    const r = rows[idx];
    const winStart = Math.max(0, idx - 89);
    const winEnd = idx;
    const winSlice = returns.slice(winStart, winEnd);
    const corrSp = winSlice.length >= 10 ? pearson(winSlice.map((x) => x.rBtc), winSlice.map((x) => x.rSpx)) : 0;
    const corrGld = winSlice.length >= 10 ? pearson(winSlice.map((x) => x.rBtc), winSlice.map((x) => x.rGld)) : 0;
    return {
      date: fmtMonthYear(r.date),
      iso: r.date,
      btc: r.btc / base.btc,
      gld: r.gld / base.gld,
      sp500: r.spx / base.spx,
      corrSp: Number(corrSp.toFixed(2)),
      corrGld: Number(corrGld.toFixed(2)),
    };
  });

  return {
    all: computeWindowStats(returns),
    train: computeWindowStats(trainReturns),
    test: computeWindowStats(testReturns),
    chartPoints,
    latestRow: rows[rows.length - 1],
  };
}

export function fmtSigned(val: number, digits = 2): string {
  return `${val >= 0 ? '+' : '−'}${Math.abs(val).toFixed(digits)}`;
}

export function downloadMarketCsv(dataset: LiveDataset, split: DataSplitConfig): void {
  const header = 'date,btc_usd,gld,sp500tr,vix,dxy,split_window';
  const lines = dataset.rows.map((r) => {
    const windowTag =
      r.date >= split.trainStart && r.date <= split.trainEnd
        ? 'train'
        : r.date >= split.testStart && r.date <= split.testEnd
          ? 'test'
          : 'outside';
    return [
      r.date,
      r.btc.toFixed(4),
      r.gld.toFixed(4),
      r.spx.toFixed(4),
      r.vix !== null ? r.vix.toFixed(2) : '',
      r.dxy !== null ? r.dxy.toFixed(3) : '',
      windowTag,
    ].join(',');
  });
  const csv = [header, ...lines].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `northbridge_market_data_${dataset.start}_to_${dataset.latestDate}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseUploadedCsv(csvText: string): LiveDataset {
  const rawLines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (rawLines.length < 25) {
    throw new Error('CSV must contain a header row and at least 24 daily price rows.');
  }
  const cols = rawLines[0].toLowerCase().split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
  const dateIdx = cols.findIndex((c) => c === 'date');
  const btcIdx = cols.findIndex((c) => c.includes('btc'));
  const gldIdx = cols.findIndex((c) => c.includes('gld') || c.includes('gold'));
  const spxIdx = cols.findIndex((c) => c.includes('sp500') || c.includes('spx') || c.includes('sp_'));
  const vixIdx = cols.findIndex((c) => c.includes('vix'));
  const dxyIdx = cols.findIndex((c) => c.includes('dxy'));

  if (dateIdx === -1 || btcIdx === -1 || gldIdx === -1 || spxIdx === -1) {
    throw new Error('CSV header must include date, btc (or btc_usd), gld, and sp500tr (or spx) columns.');
  }

  const rows: LiveMarketRow[] = [];
  for (let i = 1; i < rawLines.length; i += 1) {
    const parts = rawLines[i].split(',').map((p) => p.trim().replace(/^"|"$/g, ''));
    const date = parts[dateIdx];
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const btc = Number(parts[btcIdx]);
    const gld = Number(parts[gldIdx]);
    const spx = Number(parts[spxIdx]);
    if (!Number.isFinite(btc) || !Number.isFinite(gld) || !Number.isFinite(spx) || btc <= 0 || gld <= 0 || spx <= 0) {
      continue;
    }
    const vixRaw = vixIdx !== -1 ? Number(parts[vixIdx]) : NaN;
    const dxyRaw = dxyIdx !== -1 ? Number(parts[dxyIdx]) : NaN;
    rows.push({
      date,
      btc,
      gld,
      spx,
      vix: Number.isFinite(vixRaw) ? vixRaw : null,
      dxy: Number.isFinite(dxyRaw) ? dxyRaw : null,
    });
  }

  rows.sort((a, b) => a.date.localeCompare(b.date));
  if (rows.length < 20) {
    throw new Error('Parsed fewer than 20 valid daily price rows from the uploaded CSV.');
  }

  return {
    source: 'Uploaded CSV',
    fetchedAt: new Date().toISOString(),
    start: rows[0].date,
    end: rows[rows.length - 1].date,
    count: rows.length,
    latestDate: rows[rows.length - 1].date,
    rows,
  };
}
