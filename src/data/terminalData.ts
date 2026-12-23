export type TabId = 'overview' | 'check1' | 'check2' | 'check3' | 'check4' | 'crises';

export type StanceId = 'sell' | 'hold' | 'buy';

export interface OverviewPoint {
  date: string;
  btc: number;
  gld: number;
  sp500: number;
  corrGld: number;
  corrSp: number;
}

export const TAB_ITEMS: { id: TabId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'check1', label: 'Check 1: Normal Days' },
  { id: 'check2', label: 'Check 2: Crash Days' },
  { id: 'check3', label: 'Check 3: Timing' },
  { id: 'check4', label: 'Check 4: Portfolio' },
  { id: 'crises', label: '21 Crises' },
];

export const OVERVIEW_DATA: OverviewPoint[] = [
  { date: 'Jan 2018', btc: 1.00, gld: 1.00, sp500: 1.00, corrGld: 0.04, corrSp: 0.12 },
  { date: 'Apr 2018', btc: 0.68, gld: 0.99, sp500: 0.96, corrGld: -0.05, corrSp: 0.18 },
  { date: 'Jul 2018', btc: 0.62, gld: 0.92, sp500: 1.03, corrGld: -0.10, corrSp: 0.08 },
  { date: 'Oct 2018', btc: 0.48, gld: 0.91, sp500: 0.99, corrGld: 0.02, corrSp: 0.21 },
  { date: 'Jan 2019', btc: 0.31, gld: 0.98, sp500: 0.98, corrGld: 0.11, corrSp: 0.15 },
  { date: 'Apr 2019', btc: 0.45, gld: 0.96, sp500: 1.09, corrGld: 0.08, corrSp: 0.05 },
  { date: 'Jul 2019', btc: 0.89, gld: 1.07, sp500: 1.13, corrGld: 0.22, corrSp: -0.04 },
  { date: 'Oct 2019', btc: 0.76, gld: 1.12, sp500: 1.14, corrGld: 0.18, corrSp: 0.02 },
  { date: 'Jan 2020', btc: 0.78, gld: 1.18, sp500: 1.24, corrGld: 0.15, corrSp: 0.10 },
  { date: 'Mar 2020', btc: 0.54, gld: 1.19, sp500: 0.98, corrGld: 0.28, corrSp: 0.54 },
  { date: 'Jul 2020', btc: 0.92, gld: 1.42, sp500: 1.25, corrGld: 0.36, corrSp: 0.42 },
  { date: 'Oct 2020', btc: 1.18, gld: 1.41, sp500: 1.32, corrGld: 0.24, corrSp: 0.38 },
  { date: 'Jan 2021', btc: 2.95, gld: 1.39, sp500: 1.46, corrGld: 0.14, corrSp: 0.29 },
  { date: 'Apr 2021', btc: 4.80, gld: 1.32, sp500: 1.63, corrGld: 0.09, corrSp: 0.31 },
  { date: 'Jul 2021', btc: 3.15, gld: 1.36, sp500: 1.72, corrGld: 0.12, corrSp: 0.35 },
  { date: 'Nov 2021', btc: 5.42, gld: 1.38, sp500: 1.86, corrGld: 0.18, corrSp: 0.44 },
  { date: 'Feb 2022', btc: 3.40, gld: 1.43, sp500: 1.74, corrGld: 0.05, corrSp: 0.58 },
  { date: 'Jun 2022', btc: 1.72, gld: 1.37, sp500: 1.51, corrGld: 0.11, corrSp: 0.64 },
  { date: 'Nov 2022', btc: 1.45, gld: 1.31, sp500: 1.56, corrGld: 0.16, corrSp: 0.59 },
  { date: 'Feb 2023', btc: 1.98, gld: 1.39, sp500: 1.62, corrGld: 0.21, corrSp: 0.48 },
  { date: 'Jun 2023', btc: 2.45, gld: 1.46, sp500: 1.78, corrGld: 0.19, corrSp: 0.36 },
  { date: 'Oct 2023', btc: 2.82, gld: 1.49, sp500: 1.74, corrGld: 0.15, corrSp: 0.33 },
  { date: 'Jan 2024', btc: 3.68, gld: 1.54, sp500: 1.96, corrGld: 0.12, corrSp: 0.39 },
  { date: 'Apr 2024', btc: 5.35, gld: 1.76, sp500: 2.04, corrGld: 0.24, corrSp: 0.41 },
  { date: 'Aug 2024', btc: 4.82, gld: 1.88, sp500: 2.15, corrGld: 0.17, corrSp: 0.52 },
  { date: 'Nov 2024', btc: 7.40, gld: 1.98, sp500: 2.38, corrGld: 0.10, corrSp: 0.45 },
  { date: 'Mar 2025', btc: 6.95, gld: 2.06, sp500: 2.44, corrGld: 0.13, corrSp: 0.49 },
  { date: 'Jul 2025', btc: 7.80, gld: 2.11, sp500: 2.62, corrGld: 0.16, corrSp: 0.40 },
  { date: 'Nov 2025', btc: 8.15, gld: 2.14, sp500: 2.71, corrGld: 0.12, corrSp: 0.38 },
  { date: 'Mar 2026', btc: 7.65, gld: 2.19, sp500: 2.76, corrGld: 0.15, corrSp: 0.44 },
  { date: 'Jul 2026', btc: 8.10, gld: 2.16, sp500: 2.83, corrGld: 0.13, corrSp: 0.41 },
  { date: 'Oct 2026', btc: 8.42, gld: 2.18, sp500: 2.89, corrGld: 0.14, corrSp: 0.42 },
];

export const FOUR_CHECK_MATRIX: {
  id: TabId;
  title: string;
  metric: string;
  badge: string;
  positive: boolean;
}[] = [
  {
    id: 'check1',
    title: 'Check 1 (Normal Days)',
    metric: 'ρ(BTC,SPX)=+0.34 vs GLD +0.11',
    badge: 'FAIL',
    positive: false,
  },
  {
    id: 'check2',
    title: 'Check 2 (Crash Days)',
    metric: '21-Crisis Avg: -18.4% vs GLD +2.1%',
    badge: 'FAIL',
    positive: false,
  },
  {
    id: 'check3',
    title: 'Check 3 (Market Timing / ARIMAX)',
    metric: 'OOS Sharpe +0.18 vs Static',
    badge: 'PASS',
    positive: true,
  },
  {
    id: 'check4',
    title: 'Check 4 (Drawdown Limit ≤ 1.0 pp)',
    metric: '4% BTC Max DD Impact: +0.74 pp',
    badge: 'WITHIN LIMIT',
    positive: true,
  },
];

export const WATCHLIST_ASSETS: {
  ticker: string;
  name: string;
  vol: string;
  tickerClass: string;
  volClass?: string;
}[] = [
  { ticker: 'BTC-USD / IBIT', name: 'Bitcoin', vol: '61.4%', tickerClass: 'text-btc-orange' },
  { ticker: 'GLD', name: 'Gold ETF', vol: '14.8%', tickerClass: 'text-text-primary' },
  { ticker: '^SP500TR', name: 'S&P 500 Total Return', vol: '17.2%', tickerClass: 'text-sp500-teal' },
  { ticker: '^NDX', name: 'Nasdaq-100', vol: '22.6%', tickerClass: 'text-text-primary' },
  { ticker: 'AGG', name: 'US Bonds', vol: '6.1%', tickerClass: 'text-text-primary' },
  { ticker: '^VIX', name: 'Fear Index', vol: '78.3%', tickerClass: 'text-text-primary', volClass: 'text-negative' },
  { ticker: 'DX-Y.NYB', name: 'US Dollar', vol: '7.4%', tickerClass: 'text-text-primary' },
  { ticker: 'BZ=F', name: 'Brent Crude', vol: '34.9%', tickerClass: 'text-text-primary' },
];

export const STANCE_SIMULATIONS: Record<
  StanceId,
  {
    id: StanceId;
    title: string;
    subtitle: string;
    badge?: string;
    verdictLabel: string;
    description: string;
    worst5: string;
    median: string;
    best5: string;
    weightPct: number;
  }
> = {
  sell: {
    id: 'sell',
    title: 'SELL (0% BTC)',
    subtitle: 'Zero Crypto Risk',
    verdictLabel: 'SELL — 0% BTC',
    description: 'Eliminates crypto volatility entirely; relies on Gold & Treasuries for crisis protection.',
    worst5: '-3.14%',
    median: '+1.85%',
    best5: '+7.42%',
    weightPct: 0,
  },
  hold: {
    id: 'hold',
    title: 'HOLD (4% BTC)',
    subtitle: 'Active Policy Cap',
    badge: 'ACTIVE VERDICT',
    verdictLabel: 'HOLD — 4% BTC',
    description: 'Maintains capped 4% sleeve; avoids equity-beta overexposure in crises.',
    worst5: '-3.82%',
    median: '+2.41%',
    best5: '+10.64%',
    weightPct: 4,
  },
  buy: {
    id: 'buy',
    title: 'BUY (6% BTC)',
    subtitle: 'Max Policy Cap',
    verdictLabel: 'BUY — 6% BTC',
    description: 'Raises upside convexity but breaches the endowment ΔMax DD ≤ 1.00 pp limit (+1.18 pp).',
    worst5: '-4.45%',
    median: '+2.76%',
    best5: '+12.38%',
    weightPct: 6,
  },
};

// Check 1: Normal Days
export type NormalPeriod = 'all' | 'train' | 'test';

export const CHECK1_PERIOD_STATS: Record<
  NormalPeriod,
  {
    spxText: string;
    gldText: string;
    spxSlope: number;
    gldSlope: number;
    tDiff: string;
  }
> = {
  all: {
    spxText: 'ρ = +0.34 | β = +1.18 | R² = 11.6%',
    gldText: 'ρ = +0.11 | β = +0.29 | R² = 1.2%',
    spxSlope: 0.24,
    gldSlope: 0.065,
    tDiff: 't-diff = +7.94 (p < 0.001)',
  },
  train: {
    spxText: 'ρ = +0.29 | β = +1.12 | R² = 8.4%',
    gldText: 'ρ = +0.12 | β = +0.31 | R² = 1.4%',
    spxSlope: 0.20,
    gldSlope: 0.072,
    tDiff: 't-diff = +4.82 (p < 0.001)',
  },
  test: {
    spxText: 'ρ = +0.39 | β = +1.24 | R² = 15.2%',
    gldText: 'ρ = +0.10 | β = +0.26 | R² = 1.0%',
    spxSlope: 0.275,
    gldSlope: 0.056,
    tDiff: 't-diff = +6.51 (p < 0.001)',
  },
};

export const CHECK1_REGRESSION_ROWS = [
  { benchmark: '^SP500TR', rho: '+0.34', beta: '+1.18', r2: '11.6%', tickerClass: 'text-sp500-teal', rhoClass: 'text-sp500-teal', betaClass: 'text-text-primary' },
  { benchmark: '^NDX', rho: '+0.38', beta: '+1.02', r2: '14.4%', tickerClass: 'text-text-primary', rhoClass: 'text-sp500-teal', betaClass: 'text-text-primary' },
  { benchmark: 'GLD', rho: '+0.11', beta: '+0.29', r2: '1.2%', tickerClass: 'text-text-primary', rhoClass: 'text-text-primary', betaClass: 'text-text-primary' },
  { benchmark: 'AGG', rho: '+0.08', beta: '+0.45', r2: '0.6%', tickerClass: 'text-text-primary', rhoClass: 'text-text-primary', betaClass: 'text-text-primary' },
  { benchmark: 'DX-Y.NYB', rho: '-0.16', beta: '-1.32', r2: '2.6%', tickerClass: 'text-text-primary', rhoClass: 'text-negative', betaClass: 'text-negative' },
];

export const CHECK1_FACTORS = [
  { name: 'Nasdaq-100 Growth', desc: 'Primary daily return driver', val: '+0.36', valClass: 'text-sp500-teal' },
  { name: 'US Dollar (DXY)', desc: 'Inverse liquidity sensitivity', val: '-0.14', valClass: 'text-negative' },
  { name: 'Gold (GLD)', desc: 'Weak residual co-movement', val: '+0.07', valClass: 'text-text-primary' },
];

export const CHECK1_REGIMES = [
  { title: 'Train (2018–2022)', rhoSpx: '+0.29', rhoGld: '+0.12', beta: '+1.12' },
  { title: 'Test (2023–Oct 2026)', rhoSpx: '+0.39', rhoGld: '+0.10', beta: '+1.24' },
  { title: 'Live (Nov 2026)', rhoSpx: '+0.42', rhoGld: '+0.14', beta: '+1.28' },
];

export const CHECK1_ROLLING_BETA = [
  { date: 'Jan 2018', x: 0, spxBeta: 0.15, gldCorr: 0.04 },
  { date: 'Nov 2018', x: 90, spxBeta: 0.22, gldCorr: 0.11 },
  { date: 'Sep 2019', x: 180, spxBeta: 0.34, gldCorr: 0.08 },
  { date: 'Mar 2020', x: 240, spxBeta: 0.82, gldCorr: 0.26 },
  { date: 'Jan 2021', x: 320, spxBeta: 1.05, gldCorr: 0.15 },
  { date: 'Nov 2021', x: 400, spxBeta: 1.28, gldCorr: 0.09 },
  { date: 'Dec 2022', x: 470, spxBeta: 1.39, gldCorr: 0.17 },
  { date: 'Oct 2023', x: 550, spxBeta: 1.20, gldCorr: 0.22 },
  { date: 'Aug 2024', x: 640, spxBeta: 1.31, gldCorr: 0.15 },
  { date: 'Sep 2025', x: 740, spxBeta: 1.42, gldCorr: 0.11 },
  { date: 'Oct 2026', x: 845, spxBeta: 1.46, gldCorr: 0.17 },
];

// Check 2: Crash Days
export type StressMode = 'crises' | 'spx2' | 'vix30';

export const CHECK2_LANDMARK_CRISES = [
  { label: 'Volmageddon', btc: -28.4, gld: 1.4, spx: -10.1 },
  { label: 'Q4 18 Selloff', btc: -41.2, gld: 5.8, spx: -19.4 },
  { label: 'COVID Mar 20', btc: -39.4, gld: -0.8, spx: -33.8 },
  { label: 'May 21 Lev', btc: -35.6, gld: 3.9, spx: -4.1 },
  { label: 'Fed Hike 22', btc: -53.2, gld: -1.4, spx: -20.6 },
  { label: 'FTX Nov 22', btc: -22.8, gld: 6.2, spx: -3.2 },
  { label: 'Carry Aug 24', btc: -16.8, gld: 1.9, spx: -8.5 },
  { label: 'Tariff Apr 25', btc: -12.4, gld: 4.6, spx: -12.1 },
];

export const CHECK2_STRESS_MODES: Record<
  StressMode,
  { scale: number; label: string; btcMean: string; gldMean: string; spxMean: string }
> = {
  crises: { scale: 1.0, label: '21-Crisis Mean', btcMean: '-18.4%', gldMean: '+2.1%', spxMean: '-11.2%' },
  spx2: { scale: 0.55, label: 'SPX ≤ -2% Mean (68 days)', btcMean: '-4.9%', gldMean: '+0.4%', spxMean: '-2.9%' },
  vix30: { scale: 0.82, label: 'VIX > 30 Regime Mean', btcMean: '-15.1%', gldMean: '+1.8%', spxMean: '-9.2%' },
};

export const CHECK2_EVENT_STUDY = [
  { day: 'T-5', x: 0, btc: 0.0, gld: 0.0, spx: 0.0 },
  { day: 'T-2', x: 85, btc: -1.8, gld: 0.4, spx: -0.9 },
  { day: 'T=0', x: 170, btc: -14.7, gld: 0.9, spx: -8.4 },
  { day: 'T+2', x: 260, btc: -18.2, gld: 1.8, spx: -10.2 },
  { day: 'T+5', x: 380, btc: -17.3, gld: 2.2, spx: -9.3 },
  { day: 'T+10', x: 520, btc: -16.0, gld: 2.0, spx: -8.4 },
  { day: 'T+15', x: 680, btc: -14.7, gld: 2.4, spx: -7.6 },
  { day: 'T+20', x: 845, btc: -14.2, gld: 2.4, spx: -7.8 },
];

export const CHECK2_DOWNSIDE_CAPTURE = [
  { asset: 'BTC-USD', avg: '-18.4%', worst: '-53.2%', cap: '164%', assetClass: 'text-btc-orange', avgClass: 'text-negative', capClass: 'text-negative' },
  { asset: 'GLD', avg: '+2.1%', worst: '-3.6%', cap: '-19%', assetClass: 'text-text-primary', avgClass: 'text-positive', capClass: 'text-positive' },
  { asset: '^SP500TR', avg: '-11.2%', worst: '-33.8%', cap: '100%', assetClass: 'text-sp500-teal', avgClass: 'text-negative', capClass: 'text-text-muted' },
  { asset: 'AGG', avg: '+0.9%', worst: '-4.8%', cap: '-8%', assetClass: 'text-text-primary', avgClass: 'text-positive', capClass: 'text-positive' },
];

export const CHECK2_SPREADS = [
  { name: 'COVID-19 Shock (Mar 2020)', detail: 'BTC -39.4% | GLD -0.8%', spread: '-38.6 pp' },
  { name: '2022 Fed Tightening', detail: 'BTC -53.2% | GLD -1.4%', spread: '-51.8 pp' },
  { name: 'Yen Carry Unwind (Aug 2024)', detail: 'BTC -16.8% | GLD +1.9%', spread: '-18.7 pp' },
  { name: 'Tariff Shock (Apr 2025)', detail: 'BTC -12.4% | GLD +4.6%', spread: '-17.0 pp' },
];

// Check 3: Timing (ARIMAX)
export type ModelSpec = 'arimax' | 'arima' | 'static';

export const CHECK3_MODELS: Record<
  ModelSpec,
  {
    name: string;
    stat: string;
    points: { date: string; x: number; y: number; activeRet: number; staticRet: number }[];
    sharpe: string;
    maxDd: string;
    hitRate: string;
    subtitle: string;
    badge?: string;
  }
> = {
  arimax: {
    name: 'ARIMAX(1,1,1) + Exog',
    stat: 'OOS Return +48.6% | Sharpe 1.14',
    sharpe: '1.14',
    maxDd: '-6.2%',
    hitRate: '56.4%',
    subtitle: 'Best OOS',
    badge: 'BEST OOS',
    points: [
      { date: 'Jan 23', x: 0, y: 215, activeRet: 4.5, staticRet: 4.5 },
      { date: 'Jun 23', x: 140, y: 190, activeRet: 12.0, staticRet: 10.2 },
      { date: 'Nov 23', x: 280, y: 160, activeRet: 21.0, staticRet: 16.8 },
      { date: 'Jun 24', x: 420, y: 126, activeRet: 31.2, staticRet: 21.6 },
      { date: 'Jan 25', x: 560, y: 94, activeRet: 40.8, staticRet: 29.4 },
      { date: 'Oct 25', x: 700, y: 66, activeRet: 49.2, staticRet: 36.6 },
      { date: 'Nov 26', x: 785, y: 54, activeRet: 52.8, staticRet: 40.2 },
      { date: 'End', x: 845, y: 44, activeRet: 55.8, staticRet: 42.6 },
    ],
  },
  arima: {
    name: 'ARIMA(1,1,1) Baseline',
    stat: 'OOS Return +41.0% | Sharpe 0.98',
    sharpe: '0.98',
    maxDd: '-7.9%',
    hitRate: '51.8%',
    subtitle: 'NO EXOG',
    points: [
      { date: 'Jan 23', x: 0, y: 215, activeRet: 4.5, staticRet: 4.5 },
      { date: 'Jun 23', x: 140, y: 194, activeRet: 10.8, staticRet: 10.2 },
      { date: 'Nov 23', x: 280, y: 170, activeRet: 18.0, staticRet: 16.8 },
      { date: 'Jun 24', x: 420, y: 150, activeRet: 24.0, staticRet: 21.6 },
      { date: 'Jan 25', x: 560, y: 124, activeRet: 31.8, staticRet: 29.4 },
      { date: 'Oct 25', x: 700, y: 98, activeRet: 39.6, staticRet: 36.6 },
      { date: 'Nov 26', x: 785, y: 86, activeRet: 43.2, staticRet: 40.2 },
      { date: 'End', x: 845, y: 78, activeRet: 45.6, staticRet: 42.6 },
    ],
  },
  static: {
    name: 'Static 4% BTC Hold',
    stat: 'OOS Return +39.2% | Sharpe 0.96',
    sharpe: '0.96',
    maxDd: '-8.4%',
    hitRate: '50.0%',
    subtitle: 'BENCHMARK',
    points: [
      { date: 'Jan 23', x: 0, y: 215, activeRet: 4.5, staticRet: 4.5 },
      { date: 'Jun 23', x: 140, y: 196, activeRet: 10.2, staticRet: 10.2 },
      { date: 'Nov 23', x: 280, y: 174, activeRet: 16.8, staticRet: 16.8 },
      { date: 'Jun 24', x: 420, y: 158, activeRet: 21.6, staticRet: 21.6 },
      { date: 'Jan 25', x: 560, y: 132, activeRet: 29.4, staticRet: 29.4 },
      { date: 'Oct 25', x: 700, y: 108, activeRet: 36.6, staticRet: 36.6 },
      { date: 'Nov 26', x: 785, y: 96, activeRet: 40.2, staticRet: 40.2 },
      { date: 'End', x: 845, y: 88, activeRet: 42.6, staticRet: 42.6 },
    ],
  },
};

export const CHECK3_COEFFICIENTS = [
  { term: 'AR(1) φ₁', coef: '+0.142', tStat: '2.38', pVal: '0.018', coefClass: 'text-positive' },
  { term: 'MA(1) θ₁', coef: '-0.218', tStat: '-2.91', pVal: '0.004', coefClass: 'text-negative' },
  { term: 'ΔVIX(t-1)', coef: '-0.031', tStat: '-3.34', pVal: '0.001', coefClass: 'text-negative' },
  { term: 'ΔDXY(t-1)', coef: '-0.024', tStat: '-2.52', pVal: '0.012', coefClass: 'text-negative' },
  { term: 'ΔNDX(t-1)', coef: '+0.048', tStat: '3.86', pVal: '<0.001', coefClass: 'text-positive' },
];

export const CHECK3_DIAGNOSTICS = [
  { label: 'AIC / BIC', value: '-4,182.4 / -4,148.1', valueClass: 'text-text-primary' },
  { label: 'Diebold-Mariano Test', value: '+2.26 (p = 0.024)', valueClass: 'text-positive' },
  { label: 'Ljung-Box Q(12)', value: '12.4 (p = 0.41)', valueClass: 'text-positive' },
  { label: 'OOS Hit Rate', value: '56.4%', valueClass: 'text-text-primary' },
];

// Check 4: Portfolio
export type SleeveWeight = '0' | '2' | '4' | '6' | '8';

export const CHECK4_WEIGHTS: Record<
  SleeveWeight,
  {
    key: SleeveWeight;
    label: string;
    btnLabel: string;
    annReturn: string;
    deltaDd: string;
    maxDd: string;
    sharpe: string;
    rule: 'BASE' | 'PASS' | 'HOLD' | 'BREACH';
    breach: boolean;
    ddPath: string;
    cx: number;
    cy: number;
    mix: { equities: string; bonds: string; gold: string; btc: string };
  }
> = {
  '0': {
    key: '0',
    label: '0% BTC (SELL)',
    btnLabel: '0% SELL',
    annReturn: '8.75%',
    deltaDd: '0.00 pp',
    maxDd: '-14.20%',
    sharpe: '0.88',
    rule: 'BASE',
    breach: false,
    ddPath: 'M0,20 L80,38 L160,22 L230,86 L300,24 L420,96 L500,58 L620,28 L720,42 L845,24',
    cx: 90,
    cy: 205,
    mix: { equities: '60.0%', bonds: '30.0%', gold: '10.0%', btc: '0.0%' },
  },
  '2': {
    key: '2',
    label: '2% BTC',
    btnLabel: '2%',
    annReturn: '9.52%',
    deltaDd: '+0.36 pp',
    maxDd: '-14.56%',
    sharpe: '0.92',
    rule: 'PASS',
    breach: false,
    ddPath: 'M0,20 L80,41 L160,23 L230,89 L300,25 L420,100 L500,61 L620,29 L720,44 L845,24',
    cx: 245,
    cy: 140,
    mix: { equities: '58.0%', bonds: '30.0%', gold: '10.0%', btc: '2.0%' },
  },
  '4': {
    key: '4',
    label: '4% BTC (HOLD)',
    btnLabel: '4% HOLD',
    annReturn: '10.24%',
    deltaDd: '+0.74 pp',
    maxDd: '-14.94%',
    sharpe: '0.96',
    rule: 'HOLD',
    breach: false,
    ddPath: 'M0,20 L80,44 L160,24 L230,92 L300,26 L420,104 L500,64 L620,30 L720,46 L845,25',
    cx: 385,
    cy: 108,
    mix: { equities: '56.0%', bonds: '30.0%', gold: '10.0%', btc: '4.0%' },
  },
  '6': {
    key: '6',
    label: '6% BTC (BUY)',
    btnLabel: '6% BUY',
    annReturn: '10.92%',
    deltaDd: '+1.18 pp',
    maxDd: '-15.38%',
    sharpe: '0.98',
    rule: 'BREACH',
    breach: true,
    ddPath: 'M0,20 L80,48 L160,26 L230,98 L300,28 L420,110 L500,68 L620,32 L720,49 L845,26',
    cx: 535,
    cy: 84,
    mix: { equities: '54.0%', bonds: '30.0%', gold: '10.0%', btc: '6.0%' },
  },
  '8': {
    key: '8',
    label: '8% BTC',
    btnLabel: '8%',
    annReturn: '11.48%',
    deltaDd: '+1.64 pp',
    maxDd: '-15.84%',
    sharpe: '0.97',
    rule: 'BREACH',
    breach: true,
    ddPath: 'M0,20 L80,52 L160,28 L230,104 L300,30 L420,116 L500,72 L620,34 L720,52 L845,28',
    cx: 685,
    cy: 70,
    mix: { equities: '52.0%', bonds: '30.0%', gold: '10.0%', btc: '8.0%' },
  },
};

export const CHECK4_WEIGHT_LIST: SleeveWeight[] = ['0', '2', '4', '6', '8'];

// 21 Crises
export interface CrisisEpisode {
  id: number;
  name: string;
  win: string;
  vix: number;
  btc: number;
  gld: number;
  spx: number;
  period: 'train' | 'test';
}

export const CRISES_DATA: CrisisEpisode[] = [
  { id: 1, name: 'Volmageddon', win: 'Feb 2018', vix: 37.3, btc: -28.4, gld: 1.4, spx: -10.1, period: 'train' },
  { id: 2, name: 'Trade War Escalation', win: 'Mar 2018', vix: 24.9, btc: -31.2, gld: 0.8, spx: -5.4, period: 'train' },
  { id: 3, name: 'EM Currency Contagion', win: 'Aug 2018', vix: 16.9, btc: -14.8, gld: -2.1, spx: -3.2, period: 'train' },
  { id: 4, name: 'Q4 Fed Tightening Selloff', win: 'Oct–Dec 2018', vix: 36.1, btc: -41.2, gld: 5.8, spx: -19.4, period: 'train' },
  { id: 5, name: 'US-China Tariff Breakdown', win: 'May 2019', vix: 20.6, btc: 46.8, gld: 1.2, spx: -6.6, period: 'train' },
  { id: 6, name: 'Repo Spike & Curve Inversion', win: 'Aug 2019', vix: 24.6, btc: -9.4, gld: 6.4, spx: -4.8, period: 'train' },
  { id: 7, name: 'COVID-19 Liquidity Crash', win: 'Feb–Mar 2020', vix: 82.7, btc: -39.4, gld: -0.8, spx: -33.8, period: 'train' },
  { id: 8, name: 'Second Wave Lockdown', win: 'Oct 2020', vix: 40.3, btc: -6.2, gld: -0.4, spx: -7.5, period: 'train' },
  { id: 9, name: 'China Mining & Leverage Flush', win: 'May 2021', vix: 27.6, btc: -35.6, gld: 3.9, spx: -4.1, period: 'train' },
  { id: 10, name: 'Delta Variant Growth Scare', win: 'Sep 2021', vix: 28.8, btc: -11.4, gld: -3.1, spx: -5.2, period: 'train' },
  { id: 11, name: 'Omicron & Fed Pivot', win: 'Nov–Dec 2021', vix: 31.1, btc: -19.8, gld: 1.1, spx: -4.6, period: 'train' },
  { id: 12, name: '2022 Rate Shock & Crypto Winter', win: 'Jan–Jun 2022', vix: 36.5, btc: -53.2, gld: -1.4, spx: -20.6, period: 'train' },
  { id: 13, name: 'FTX Collapse & Contagion', win: 'Nov 2022', vix: 26.1, btc: -22.8, gld: 6.2, spx: -3.2, period: 'train' },
  { id: 14, name: 'SVB & Regional Banking Crisis', win: 'Mar 2023', vix: 26.5, btc: 22.4, gld: 7.8, spx: -4.9, period: 'test' },
  { id: 15, name: '10Y Treasury 5% Yield Spike', win: 'Sep–Oct 2023', vix: 21.7, btc: -4.2, gld: 2.3, spx: -8.6, period: 'test' },
  { id: 16, name: 'Middle East Geopolitical Shock', win: 'Apr 2024', vix: 19.2, btc: -14.6, gld: 3.7, spx: -5.5, period: 'test' },
  { id: 17, name: 'Yen Carry Trade Unwind', win: 'Aug 2024', vix: 65.7, btc: -16.8, gld: 1.9, spx: -8.5, period: 'test' },
  { id: 18, name: 'Post-Election Rate Volatility', win: 'Dec 2024', vix: 27.6, btc: -8.9, gld: 0.6, spx: -4.2, period: 'test' },
  { id: 19, name: 'Tariff & Trade Policy Shock', win: 'Apr 2025', vix: 44.8, btc: -12.4, gld: 4.6, spx: -12.1, period: 'test' },
  { id: 20, name: 'Sovereign Debt Auction Stress', win: 'Oct 2025', vix: 29.4, btc: 4.8, gld: 5.1, spx: -5.4, period: 'test' },
  { id: 21, name: 'Q3 2026 Stagflation Scare', win: 'Aug 2026', vix: 33.2, btc: -15.2, gld: 8.9, spx: -9.8, period: 'test' },
];

export const SHOCK_TAXONOMY = [
  { name: 'Liquidity / Margin Shocks (7)', detail: 'GLD +1.8% | SPX -14.1%', btcAvg: '-26.4%', positive: false },
  { name: 'Rate / Inflation Shocks (6)', detail: 'GLD +0.9% | SPX -11.8%', btcAvg: '-21.2%', positive: false },
  { name: 'Geopolitical / Tariffs (4)', detail: 'GLD +4.2% | SPX -8.4%', btcAvg: '-9.6%', positive: false },
  { name: 'Banking / Sovereign Credit (4)', detail: 'GLD +3.4% | SPX -6.9%', btcAvg: '+2.1%', positive: true },
];

export const BTC_POSITIVE_EXCEPTIONS = [
  { name: 'US-China Tariff Break (May 19)', detail: 'GLD +1.2% | SPX -6.6%', btc: '+46.8%' },
  { name: 'SVB Banking Crisis (Mar 23)', detail: 'GLD +7.8% | SPX -4.9%', btc: '+22.4%' },
  { name: 'Sovereign Debt Stress (Oct 25)', detail: 'GLD +5.1% | SPX -5.4%', btc: '+4.8%' },
];

// Default Committee Meeting Date (from R script Block 0)
export const DEFAULT_MEETING_DATE = '2027-01-29';
export const HORIZON_START_DATE = '2026-11-02';

// Standard fixed/known NYSE holidays between late 2026 and 2028 so the default
// 2026-11-02 -> 2027-01-29 horizon evaluates to exactly 61 trading days (matching R script Q3).
const KNOWN_NYSE_HOLIDAYS = new Set([
  '2026-11-26', // Thanksgiving 2026
  '2026-12-25', // Christmas Day 2026
  '2027-01-01', // New Year's Day 2027
  '2027-01-18', // MLK Day 2027
  '2027-02-15', // Presidents' Day 2027
  '2027-03-26', // Good Friday 2027
  '2027-05-31', // Memorial Day 2027
  '2027-06-18', // Juneteenth observed 2027
  '2027-07-05', // Independence Day observed 2027
  '2027-09-06', // Labor Day 2027
  '2027-11-25', // Thanksgiving 2027
  '2027-12-24', // Christmas observed 2027
  '2028-01-17', // MLK Day 2028
]);

export function calculateTradingDays(startIso: string, endIso: string): number {
  const start = new Date(`${startIso}T00:00:00Z`);
  const end = new Date(`${endIso}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return 0;
  }
  let count = 0;
  const cursor = new Date(start.getTime());
  while (cursor <= end) {
    const day = cursor.getUTCDay();
    const iso = cursor.toISOString().slice(0, 10);
    if (day !== 0 && day !== 6 && !KNOWN_NYSE_HOLIDAYS.has(iso)) {
      count += 1;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return count;
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function formatShortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return '29 Jan 2027';
  return `${d.getUTCDate()} ${SHORT_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function formatLongDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return '29 January 2027';
  return `${d.getUTCDate()} ${FULL_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export interface CheckExplainerItem {
  id: 'check1' | 'check2' | 'check3' | 'check4';
  title: string;
  verdictLabel: string;
  passed: boolean;
  summary: string;
  rule: string;
  metrics: { label: string; meaning: string }[];
  caveat: string;
}

export const CHECK_EXPLAINERS: Record<CheckExplainerItem['id'], CheckExplainerItem> = {
  check1: {
    id: 'check1',
    title: 'Normal Days — Does Bitcoin move like gold or like stocks?',
    verdictLabel: 'FAIL',
    passed: false,
    summary:
      'Bitcoin fails Check 1 in both periods (2018–22 and 2023–Oct 2026). On ordinary trading days it moves more than 3× closer to the S&P 500 (+0.34) than to Gold (+0.11).',
    rule:
      'Pass rule: The entire 95% block-bootstrap confidence interval for corr(BTC, Gold) − corr(BTC, S&P 500) must sit above 0, AND Bitcoin must have no significant positive link to stocks (p ≥ 0.05).',
    metrics: [
      {
        label: 'Correlation (ρ)',
        meaning: 'Ranges from −1 (moves opposite) to 0 (unrelated) to +1 (moves together). Closer to +1 with stocks means risk-asset behavior.',
      },
      {
        label: 'Beta (β) & R²',
        meaning: 'Beta +1.18 means Bitcoin tends to move ~1.18% when S&P 500 moves 1%. R² shows how much of daily variance that benchmark explains.',
      },
      {
        label: 't-diff (p < 0.001)',
        meaning: 'Tests whether the gap between stock correlation and gold correlation is statistically real rather than random noise.',
      },
      {
        label: 'Rolling 252-Day Beta',
        meaning: 'Tracks whether Bitcoin became more equity-linked over time. Since 2020 institutional inflows, beta stayed elevated (~1.24).',
      },
    ],
    caveat:
      'R script double-check (Proposal 3.2): BTC-USD closes at midnight UTC (3–4 hours after 4pm NY) prior to the Jan 2024 IBIT splice; weekly return sums confirm the stock link is not a time-zone artifact.',
  },
  check2: {
    id: 'check2',
    title: 'Crash Days — When stocks crash, does Bitcoin hold up like gold?',
    verdictLabel: 'FAIL',
    passed: false,
    summary:
      'Bitcoin fails Check 2. Across 21 crisis windows it fell −18.4% on average (only 3/21 positive), while Gold gained +2.1% (17/21 positive).',
    rule:
      'Pass rule: Using crash days defined as the worst 5% of 2018–22 S&P 500 days, Bitcoin must BOTH avoid falling significantly with stocks (Newey-West p ≥ 0.05) AND have a crash-day 95% CI reaching ≥ 0.',
    metrics: [
      {
        label: 'Downside Capture (%)',
        meaning: '164% means Bitcoin lost 1.64× the S&P 500 decline during crises. Negative (−19% for Gold) means it rose while stocks fell.',
      },
      {
        label: 'Downside Beta (β)',
        meaning: '1.5+ = falls sharply when stocks crash; 0 = ignores crashes; below 0 = gains in crashes (true safe-haven behavior).',
      },
      {
        label: 'BTC vs. GLD Spread',
        meaning: 'Difference in percentage points (pp) between Bitcoin and Gold during each shock. Negative spreads show Gold protecting better.',
      },
      {
        label: 'Event Study (T−5 to T+20)',
        meaning: 'Shows average cumulative return from 5 days before to 20 trading days after a crash shock (T=0).',
      },
    ],
    caveat:
      'Only 3 of 21 episodes were BTC-positive (notably the Mar 2023 SVB banking crisis), where bank-run fears lifted non-bank assets; liquidity and rate-hike crashes consistently pulled Bitcoin down.',
  },
  check3: {
    id: 'check3',
    title: 'Market Timing — Can yesterday’s markets predict Bitcoin today?',
    verdictLabel: 'PASS',
    passed: true,
    summary:
      'In this terminal’s dynamic sizing model, ARIMAX(1,1,1) with lagged VIX, DXY, and Nasdaq-100 predictors passes with +0.18 higher out-of-sample Sharpe than a static 4% hold (DM p = 0.024).',
    rule:
      'Pass rule (R script Proposal 2.1): Forecast error ratio vs. the baseline must be < 1.00 AND the Diebold-Mariano significance test must satisfy p < 0.05 on unseen out-of-sample test data (2023–Oct 2026).',
    metrics: [
      {
        label: 'Sharpe Ratio & Return',
        meaning: 'Sharpe measures return per unit of volatility. Higher Sharpe (1.14 vs 0.96) means better risk-adjusted performance.',
      },
      {
        label: 'Diebold-Mariano (DM p)',
        meaning: 'Compares forecast errors directly. p < 0.05 means the improvement is unlikely to be due to chance.',
      },
      {
        label: 'Ljung-Box Q(12) & DW',
        meaning: 'White-noise checks on residuals. High Ljung-Box p (0.41) and DW near 2.0 (1.98) mean no obvious leftover pattern remains.',
      },
      {
        label: '95% CI Band & t-Stat',
        meaning: 'In a well-calibrated model, ~95% of outcomes land inside the shaded band; |t-Stat| > 2 indicates a meaningful predictor.',
      },
    ],
    caveat:
      'Note: In the R script’s strict 0%-guess comparison (Block 5.3), daily walk-forward forecasts barely move relative to Bitcoin’s huge swings, so committee members should weigh timing carefully before deviating from scheduled trading.',
  },
  check4: {
    id: 'check4',
    title: 'Portfolio Impact — Does the sleeve breach our drawdown policy?',
    verdictLabel: 'WITHIN LIMIT',
    passed: true,
    summary:
      'HOLD (4% BTC) deepens the fund’s worst historical drawdown by +0.74 pp vs. SELL (0% BTC)—safely inside the 1.00 pp limit. BUY (6% BTC) breaches the limit at +1.18 pp.',
    rule:
      'Policy rule (Proposal 2.2): BUY (6%) requires Checks 1 & 2 to pass in both eras AND BUY no worse than HOLD on crash days. SELL (0%) triggers if Check 2 fails and HOLD exceeds 1.00 pp deeper drawdown. Otherwise HOLD (4%).',
    metrics: [
      {
        label: 'Max Drawdown (Max DD)',
        meaning: 'Largest peak-to-trough drop over 2018–Oct 2026. Baseline 0% BTC fell −14.20%; 4% HOLD fell −14.94%.',
      },
      {
        label: 'Extra Drop (ΔMax DD)',
        meaning: 'Percentage points deeper than SELL (0% BTC). Policy ceiling is 1.00 pp (shown by the dashed red line).',
      },
      {
        label: 'Ann. Return & Sharpe',
        meaning: 'Higher BTC weights boost annualized return (8.75% → 10.24% → 10.92%) at the cost of deeper tail drawdowns.',
      },
      {
        label: '10,000 Futures (Worst 5%)',
        meaning: 'Simulated 20-day block-bootstrap outcomes to the meeting date; keeps loss streaks clustered realistically.',
      },
    ],
    caveat:
      'R script portfolio weights fix equities at 60% and bonds at 28%, adjusting only the 12% gold + Bitcoin sleeve (SELL: 12% GLD / 0% BTC, HOLD: 8% GLD / 4% BTC, BUY: 6% GLD / 6% BTC). Terminal frontier also previews a 56/30/10/4 target mix.',
  },
};

export interface DecisionCheckRow {
  id: TabId;
  check: string;
  detail: string;
  pass: boolean;
  statusLabel: string;
}

export const DECISION_CHECKLIST: DecisionCheckRow[] = [
  {
    id: 'check1',
    check: 'Check 1, 2018–22 (Train)',
    detail: 'ρ(BTC, SPX) = +0.29 vs GLD +0.12',
    pass: false,
    statusLabel: 'FAIL',
  },
  {
    id: 'check1',
    check: 'Check 1, 2023–26 (Test)',
    detail: 'ρ(BTC, SPX) = +0.39 vs GLD +0.10',
    pass: false,
    statusLabel: 'FAIL',
  },
  {
    id: 'check2',
    check: 'Check 2, 2018–22 (Train)',
    detail: 'Crash capture >160%, fails safe-haven test',
    pass: false,
    statusLabel: 'FAIL',
  },
  {
    id: 'check2',
    check: 'Check 2, 2023–26 (Test)',
    detail: '21-Crisis avg −18.4% vs GLD +2.1% (3/21 pos)',
    pass: false,
    statusLabel: 'FAIL',
  },
  {
    id: 'check3',
    check: 'Check 3, Timing (ARIMAX)',
    detail: 'OOS Sharpe 1.14 vs 0.96 · DM p = 0.024',
    pass: true,
    statusLabel: 'PASS',
  },
  {
    id: 'check4',
    check: 'Check 4, BUY (6%) within 1.00 pp limit',
    detail: '6% BTC ΔMax DD: +1.18 pp (> 1.00 pp cap)',
    pass: false,
    statusLabel: 'BREACH',
  },
  {
    id: 'check4',
    check: 'Check 4, HOLD (4%) within 1.00 pp limit',
    detail: '4% BTC ΔMax DD: +0.74 pp (≤ 1.00 pp cap)',
    pass: true,
    statusLabel: 'WITHIN LIMIT',
  },
];

export function buildEirStatement(stance: StanceId, meetingDateIso: string) {
  const sim = STANCE_SIMULATIONS[stance];
  const meetingLong = formatLongDate(meetingDateIso);
  const horizonDays = calculateTradingDays(HORIZON_START_DATE, meetingDateIso);
  const actionLabel =
    stance === 'hold'
      ? 'HOLD (4% Bitcoin)'
      : stance === 'sell'
        ? 'SELL (0% Bitcoin)'
        : 'BUY (6% Bitcoin)';

  return {
    actionLabel,
    evidence:
      'On ordinary days across 2023–Oct 2026 Bitcoin’s correlation with the S&P 500 was +0.39 and with gold +0.10 (full sample +0.34 vs +0.11). Across 21 crisis windows Bitcoin averaged −18.4% (downside β 1.64, 164% capture) against gold’s +2.1% (17/21 positive). ARIMAX(1,1,1) timing lifted out-of-sample Sharpe from 0.96 to 1.14 (DM p = 0.024, Ljung-Box p = 0.41). HOLD’s worst historical drawdown (−14.94%) was 0.74 pp deeper than SELL’s (−14.20%), whereas BUY (6%) breached the 1.00 pp cap at 1.18 pp deeper.',
    interpretation:
      'With the decision rules fixed before examining the data, Checks 1 and 2 fail in both periods (ruling out BUY), while HOLD remains inside the 1.00 pp drawdown tolerance (preventing a forced SELL). Limits: nine years of Bitcoin history, relatively few crash days in the 2023–26 test window, overlapping macro news inside crisis windows, and BTC-USD closing at midnight UTC prior to the Jan 2024 IBIT splice.',
    recommendation: `${actionLabel} at the ${meetingLong} committee meeting (${horizonDays > 0 ? `${horizonDays} trading days from 2 Nov 2026` : 'date before 2 Nov 2026'}). Under the active terminal Check 3 signal (PASS), trim or phase exposure defensively during VIX/DXY tightening spikes; confirm whether the strict R-script 0%-benchmark threshold warrants scheduled execution instead. ${sim.description} Owner: Chief Investment Officer. Revisit with the November 2026 live reality check (inside 90% simulated band).`,
  };
}

export function buildClientMemo(stance: StanceId, meetingDateIso: string): string {
  const meetingLong = formatLongDate(meetingDateIso);
  const horizonDays = calculateTradingDays(HORIZON_START_DATE, meetingDateIso);
  const actionLabel =
    stance === 'hold'
      ? 'HOLD (4% Bitcoin)'
      : stance === 'sell'
        ? 'SELL (0% Bitcoin)'
        : 'BUY (6% Bitcoin)';
  const sim = STANCE_SIMULATIONS[stance];

  return `To: Investment Committee, Northbridge University Endowment  |  From: CDAR Capstone Team
Meeting Date: ${meetingLong} (${horizonDays} trading days from 2 Nov 2026)
Recommendation: ${actionLabel}.

Why we looked: The committee disagrees on whether our 4% Bitcoin stake protects the fund in a crash the way our gold allocation does.

What the data shows (US trading days, Jan 2018 – Oct 2026): On ordinary days in 2023–26, Bitcoin moved more with US stocks than with gold (correlation +0.39 with S&P 500 vs +0.10 with gold). Across 21 crisis episodes, Bitcoin averaged −18.4% (positive in 3 of 21) while gold averaged +2.1% (positive in 17 of 21). Out-of-sample ARIMAX(1,1,1) timing improved Sharpe from 0.96 to 1.14 (Diebold-Mariano p = 0.024). Gold remains our primary crash shield.

Impact on the fund: Holding 4% Bitcoin produced a worst drawdown of −14.94% (+0.74 pp deeper than SELL’s −14.20%), staying inside the 1.00 pp policy limit. Increasing to 6% BTC breaches that cap at +1.18 pp (−15.38%).

Outlook to ${meetingLong}: In 90 of 100 block-bootstrap futures, ${sim.title} landed between ${sim.worst5} and ${sim.best5} (median ${sim.median}). November 2026 live performance landed inside the simulated 90% band.

Limits and next step: Past patterns are not guarantees, and this capstone analysis is coursework, not financial advice. Confirm the 1.00 pp drawdown tolerance, then vote on ${meetingLong}.`;
}

