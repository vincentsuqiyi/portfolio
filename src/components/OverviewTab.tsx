import { useMemo, useRef, useState } from 'react';
import {
  calculateTradingDays,
  DataSplitConfig,
  EvaluatedChecks,
  formatCompactRange,
  formatShortDate,
  formatShortRange,
  getChartSplitFraction,
  HORIZON_START_DATE,
  OVERVIEW_DATA,
  PolicyConfig,
  STANCE_SIMULATIONS,
  StanceId,
  TabId,
  WATCHLIST_ASSETS,
} from '../data/terminalData';
import { useElementWidth } from '../hooks/useElementWidth';
import type { LiveAnalytics, LiveDataset } from '../lib/marketData';

interface OverviewTabProps {
  selectedStance: StanceId;
  onSelectStance: (stance: StanceId) => void;
  onNavigateTab: (tab: TabId) => void;
  meetingDate: string;
  dataSplit: DataSplitConfig;
  policy: PolicyConfig;
  evaluatedChecks: EvaluatedChecks;
  liveDataset: LiveDataset | null;
  liveAnalytics: LiveAnalytics | null;
}

type TimeframeId = '1D' | '1W' | '90D' | 'ALL';

const TF_CONFIG: { id: TimeframeId; label: string; sliceStart: number }[] = [
  { id: '1D', label: '1D', sliceStart: 26 },
  { id: '1W', label: '1W', sliceStart: 24 },
  { id: '90D', label: '90D Rolling', sliceStart: 20 },
  { id: 'ALL', label: '2018–2026', sliceStart: 0 },
];

const CRISIS_BANDS_ALL = [
  { startFrac: 35 / 845, widthFrac: 22 / 845, label: 'Volmageddon' },
  { startFrac: 210 / 845, widthFrac: 26 / 845, label: 'COVID' },
  { startFrac: 405 / 845, widthFrac: 58 / 845, label: '2022 Tightening' },
  { startFrac: 645 / 845, widthFrac: 18 / 845, label: 'Carry Unwind' },
  { startFrac: 760 / 845, widthFrac: 20 / 845, label: 'Tariff Shock' },
];

export function OverviewTab({
  selectedStance,
  onSelectStance,
  onNavigateTab,
  meetingDate,
  dataSplit,
  policy,
  evaluatedChecks,
  liveDataset,
  liveAnalytics,
}: OverviewTabProps) {
  const tradingDays = calculateTradingDays(HORIZON_START_DATE, meetingDate);
  const formattedMeetingDate = formatShortDate(meetingDate);
  const trainCompact = formatCompactRange(dataSplit.trainStart, dataSplit.trainEnd);
  const testCompact = formatCompactRange(dataSplit.testStart, dataSplit.testEnd);
  const chartEndIso = liveDataset?.latestDate ?? '2026-11-30';
  const splitFrac = getChartSplitFraction(dataSplit.trainEnd, '2018-01-01', chartEndIso);
  const testEndFrac = getChartSplitFraction(dataSplit.testEnd, '2018-01-01', chartEndIso);
  const [tf, setTf] = useState<TimeframeId>('ALL');
  const [showSeries, setShowSeries] = useState({ btc: true, gld: true, sp500: true });
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const chartWrapRef = useRef<HTMLDivElement>(null);
  const svgWidth = useElementWidth(chartWrapRef, 860);
  const plotW = Math.max(200, svgWidth - 58);

  const sourcePoints = liveAnalytics ? liveAnalytics.chartPoints : OVERVIEW_DATA;
  const subset = useMemo(() => {
    if (tf === 'ALL') return sourcePoints;
    const len = sourcePoints.length;
    const count = tf === '1D' ? 4 : tf === '1W' ? 7 : 12;
    return sourcePoints.slice(Math.max(0, len - count));
  }, [tf, sourcePoints]);

  const activePoint = hoverIdx !== null && subset[hoverIdx] ? subset[hoverIdx] : subset[subset.length - 1];

  const mainH = 276;
  const corrH = 128;

  const logMin = Math.log10(0.25);
  const logMax = Math.log10(25.0);

  const yLog = (val: number) => {
    const norm = (Math.log10(val) - logMin) / (logMax - logMin);
    return 240 - norm * 220;
  };

  const yCorr = (val: number) => {
    if (val >= 0) return 64 - (val / 0.8) * 44;
    return 64 + (Math.abs(val) / 0.6) * 44;
  };

  const xAt = (idx: number) => (subset.length <= 1 ? 0 : (idx / (subset.length - 1)) * plotW);

  const buildPath = (getter: (d: (typeof subset)[number]) => number, yFn: (v: number) => number) =>
    subset.map((d, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yFn(getter(d)).toFixed(1)}`).join(' ');

  const btcPath = buildPath((d) => d.btc, yLog);
  const gldPath = buildPath((d) => d.gld, yLog);
  const spPath = buildPath((d) => d.sp500, yLog);
  const corrGldPath = buildPath((d) => d.corrGld, yCorr);
  const corrSpPath = buildPath((d) => d.corrSp, yCorr);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = Math.max(0, Math.min(plotW, e.clientX - rect.left));
    const idx = Math.round((relX / plotW) * (subset.length - 1));
    setHoverIdx(Math.max(0, Math.min(subset.length - 1, idx)));
  };

  const toggleSeries = (key: 'btc' | 'gld' | 'sp500') => {
    setShowSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const xLabels = useMemo(() => {
    if (tf === 'ALL') {
      const endLabel = liveDataset ? formatShortDate(liveDataset.latestDate) : 'Oct 26';
      return [
        { frac: 0.03, label: '2018' },
        { frac: 0.16, label: '2019' },
        { frac: 0.285, label: '2020' },
        { frac: 0.41, label: '2021' },
        { frac: 0.535, label: '2022' },
        { frac: 0.655, label: '2023' },
        { frac: 0.78, label: '2024' },
        { frac: 0.90, label: '2025' },
        { frac: 0.97, label: endLabel },
      ];
    }
    const step = Math.max(1, Math.floor((subset.length - 1) / 5));
    const items: { frac: number; label: string }[] = [];
    for (let i = 0; i < subset.length; i += step) {
      items.push({ frac: i / (subset.length - 1), label: subset[i].date });
    }
    if (items[items.length - 1]?.label !== subset[subset.length - 1].date) {
      items.push({ frac: 1, label: subset[subset.length - 1].date });
    }
    return items;
  }, [tf, subset, liveDataset]);

  const snapX = hoverIdx !== null ? xAt(hoverIdx) : null;
  const activeSim = STANCE_SIMULATIONS[selectedStance];

  return (
    <>
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 border-b border-border-subtle">
        {/* Main Chart Area */}
        <section
          aria-label="Primary Financial Charts"
          className="lg:col-span-8 xl:col-span-9 flex flex-col lg:border-r border-border-subtle bg-dark-surface min-w-0"
        >
          {/* Chart Header Toolbar */}
          <div className="px-md py-sm bg-dark-surface-container border-b border-border-subtle flex flex-wrap items-center justify-between gap-sm">
            <div className="flex items-center gap-md flex-wrap">
              <div className="flex items-center gap-xs">
                <h1 className="font-title text-title-sm text-text-primary">
                  Is Bitcoin Truly Digital Gold?
                </h1>
                <span className="font-label text-label-sm px-xs py-xs rounded-sm bg-dark-surface border border-border-subtle text-text-muted">
                  Overview
                </span>
              </div>

              {/* Timeframe Toggles */}
              <div
                className="inline-flex items-center bg-dark-surface rounded-sm border border-border-subtle p-xs gap-xs"
                role="group"
                aria-label="Timeframe"
              >
                {TF_CONFIG.map((item) => {
                  const pressed = tf === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={pressed}
                      onClick={() => {
                        setTf(item.id);
                        setHoverIdx(null);
                      }}
                      className={`px-sm py-xs rounded-sm font-label text-label-sm transition-colors duration-state-change cursor-pointer tabular-nums whitespace-nowrap border ${
                        pressed
                          ? 'bg-dark-surface-elevated text-text-primary border-border-strong'
                          : 'text-text-muted hover:text-text-primary border-transparent'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Asset Comparison Chips */}
            <div className="flex items-center gap-xs" role="group" aria-label="Asset Series Toggles">
              <button
                type="button"
                aria-pressed={showSeries.btc}
                onClick={() => toggleSeries('btc')}
                className={`inline-flex items-center gap-xs px-sm py-xs rounded-sm bg-dark-surface border border-border-strong text-text-primary cursor-pointer transition-opacity duration-state-change whitespace-nowrap ${
                  showSeries.btc ? 'opacity-100' : 'opacity-40'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-btc-orange" aria-hidden="true" />
                <span className="font-label text-label-sm">Bitcoin</span>
              </button>
              <button
                type="button"
                aria-pressed={showSeries.gld}
                onClick={() => toggleSeries('gld')}
                className={`inline-flex items-center gap-xs px-sm py-xs rounded-sm bg-dark-surface border border-border-strong text-text-primary cursor-pointer transition-opacity duration-state-change whitespace-nowrap ${
                  showSeries.gld ? 'opacity-100' : 'opacity-40'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-gold-blue" aria-hidden="true" />
                <span className="font-label text-label-sm">Gold</span>
              </button>
              <button
                type="button"
                aria-pressed={showSeries.sp500}
                onClick={() => toggleSeries('sp500')}
                className={`inline-flex items-center gap-xs px-sm py-xs rounded-sm bg-dark-surface border border-border-strong text-text-primary cursor-pointer transition-opacity duration-state-change whitespace-nowrap ${
                  showSeries.sp500 ? 'opacity-100' : 'opacity-40'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-sp500-teal" aria-hidden="true" />
                <span className="font-label text-label-sm">S&amp;P 500</span>
              </button>
            </div>
          </div>

          {/* Main Chart Panel: Growth of $1 */}
          <div className="relative flex-1 min-h-72 border-b border-border-subtle bg-dark-surface p-md flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-sm mb-sm z-10">
              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-text-primary">
                  Growth of $1 (Log Scale, {formatShortRange(dataSplit.trainStart, dataSplit.testEnd)})
                </span>
                <div className="flex flex-wrap items-center gap-md tabular-nums">
                  <div className="inline-flex items-center gap-xs">
                    <span className="w-2 h-2 rounded-full bg-btc-orange" aria-hidden="true" />
                    <span className="font-body text-body-sm text-text-muted">BTC-USD:</span>
                    <span className="font-body text-body-sm font-semibold text-btc-orange">
                      ${activePoint.btc.toFixed(2)}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-xs">
                    <span className="w-2 h-2 rounded-full bg-gold-blue" aria-hidden="true" />
                    <span className="font-body text-body-sm text-text-muted">GLD:</span>
                    <span className="font-body text-body-sm font-semibold text-text-primary">
                      ${activePoint.gld.toFixed(2)}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-xs">
                    <span className="w-2 h-2 rounded-full bg-sp500-teal" aria-hidden="true" />
                    <span className="font-body text-body-sm text-text-muted">^SP500TR:</span>
                    <span className="font-body text-body-sm font-semibold text-sp500-teal">
                      ${activePoint.sp500.toFixed(2)}
                    </span>
                  </div>
                  <span className="font-mono text-mono-sm text-text-muted">{activePoint.date}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-md tabular-nums">
                {liveDataset && (
                  <span className="font-mono text-[11px] px-xs py-0.5 rounded-sm bg-positive-container text-positive">
                    LIVE TO {formatShortDate(liveDataset.latestDate).toUpperCase()}
                  </span>
                )}
                <span className="font-label text-label-sm text-text-muted">
                  Train: <span className="text-text-primary">{trainCompact}</span>
                </span>
                <span className="font-label text-label-sm text-text-muted">
                  Test: <span className="text-positive">{testCompact}</span>
                </span>
                <span className="font-label text-label-sm text-text-muted">21 Crisis Events Shaded</span>
              </div>
            </div>

            <div ref={chartWrapRef} className="relative flex-1 w-full min-h-64 select-none">
              <svg
                width={svgWidth}
                height={mainH}
                className="block overflow-visible cursor-crosshair"
                onMouseMove={handleMouseMove}
                onMouseLeave={() => setHoverIdx(null)}
              >
                {/* Horizontal Gridlines */}
                <g stroke="#2A2E39" strokeWidth="1">
                  {[24, 76, 128, 180, 232].map((y) => (
                    <line key={y} x1={0} y1={y} x2={plotW} y2={y} />
                  ))}
                </g>

                {/* Crisis Shading Bands (full view) */}
                {tf === 'ALL' && (
                  <g opacity="0.14">
                    {CRISIS_BANDS_ALL.map((band) => (
                      <rect
                        key={band.label}
                        x={band.startFrac * plotW}
                        y={10}
                        width={band.widthFrac * plotW}
                        height={240}
                        fill="#F23645"
                      />
                    ))}
                  </g>
                )}

                {/* Train / Test / Live Split Dividers */}
                {tf === 'ALL' && (
                  <>
                    <line
                      x1={splitFrac * plotW}
                      y1={10}
                      x2={splitFrac * plotW}
                      y2={250}
                      stroke="#2962FF"
                      strokeWidth="1.25"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={Math.min(plotW - 44, splitFrac * plotW + 6)}
                      y={20}
                      fill="#8BAEFF"
                      fontFamily="Inter, sans-serif"
                      fontSize="10"
                    >
                      Test start
                    </text>
                    <line
                      x1={testEndFrac * plotW}
                      y1={10}
                      x2={testEndFrac * plotW}
                      y2={250}
                      stroke="#18A089"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                  </>
                )}

                {/* Series Paths */}
                {showSeries.sp500 && (
                  <path d={spPath} fill="none" stroke="#00B894" strokeWidth="2" strokeLinejoin="round" />
                )}
                {showSeries.gld && (
                  <path d={gldPath} fill="none" stroke="#257DE0" strokeWidth="2" strokeLinejoin="round" />
                )}
                {showSeries.btc && (
                  <path d={btcPath} fill="none" stroke="#F47230" strokeWidth="2.2" strokeLinejoin="round" />
                )}

                {/* Right Y-Axis Labels */}
                <g fill="#8A8D98" fontFamily="Inter, sans-serif" fontSize="11" textAnchor="start">
                  <text x={plotW + 8} y={28}>$20.00</text>
                  <text x={plotW + 8} y={80}>$10.00</text>
                  <text x={plotW + 8} y={132}>$4.00</text>
                  <text x={plotW + 8} y={184}>$1.50</text>
                  <text x={plotW + 8} y={236}>$0.50</text>
                </g>

                {/* X-Axis Labels */}
                <g fill="#8A8D98" fontFamily="Inter, sans-serif" fontSize="11" textAnchor="middle">
                  {xLabels.map((lbl, i) => (
                    <text key={`${lbl.label}-${i}`} x={lbl.frac * plotW} y={268}>
                      {lbl.label}
                    </text>
                  ))}
                </g>

                {/* Crosshair */}
                {snapX !== null && (
                  <g>
                    <line
                      x1={snapX}
                      y1={10}
                      x2={snapX}
                      y2={250}
                      stroke="#8A8D98"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                    {showSeries.btc && (
                      <circle cx={snapX} cy={yLog(activePoint.btc)} r="4" fill="#F47230" stroke="#131722" strokeWidth="1.5" />
                    )}
                    {showSeries.gld && (
                      <circle cx={snapX} cy={yLog(activePoint.gld)} r="4" fill="#257DE0" stroke="#131722" strokeWidth="1.5" />
                    )}
                    {showSeries.sp500 && (
                      <circle cx={snapX} cy={yLog(activePoint.sp500)} r="4" fill="#00B894" stroke="#131722" strokeWidth="1.5" />
                    )}
                  </g>
                )}
              </svg>

              {/* Floating Crosshair Tooltip */}
              {snapX !== null && (
                <div
                  className="pointer-events-none absolute top-2 bg-dark-surface-container border border-border-strong rounded-sm px-sm py-xs tabular-nums z-20 min-w-36"
                  style={{
                    left: snapX > plotW * 0.72 ? snapX - 156 : snapX + 14,
                  }}
                >
                  <div className="font-mono text-mono-sm text-text-primary mb-xs">{activePoint.date}</div>
                  <div className="flex items-center justify-between gap-md">
                    <span className="font-label text-label-sm text-btc-orange">BTC</span>
                    <span className="font-label text-label-sm text-text-primary">${activePoint.btc.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-md">
                    <span className="font-label text-label-sm text-gold-blue">GLD</span>
                    <span className="font-label text-label-sm text-text-primary">${activePoint.gld.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-md">
                    <span className="font-label text-label-sm text-sp500-teal">SP500</span>
                    <span className="font-label text-label-sm text-text-primary">${activePoint.sp500.toFixed(2)}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Sub-Pane Chart: 90-Day Rolling Correlation */}
          <div className="bg-dark-surface p-md flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-sm mb-xs">
              <div className="flex flex-wrap items-center gap-md">
                <span className="font-label text-label-md text-text-primary">
                  90-Day Rolling Correlation with Bitcoin
                </span>
                <div className="flex items-center gap-md tabular-nums">
                  <span className="inline-flex items-center gap-xs">
                    <span className="w-2.5 h-0.5 bg-gold-blue inline-block" aria-hidden="true" />
                    <span className="font-body text-body-sm text-text-muted">BTC–Gold:</span>
                    <span className="font-body text-body-sm text-text-primary">
                      {activePoint.corrGld >= 0 ? '+' : ''}
                      {activePoint.corrGld.toFixed(2)}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-xs">
                    <span className="w-2.5 h-0.5 bg-sp500-teal inline-block" aria-hidden="true" />
                    <span className="font-body text-body-sm text-text-muted">BTC–S&amp;P 500:</span>
                    <span className="font-body text-body-sm text-sp500-teal">
                      {activePoint.corrSp >= 0 ? '+' : ''}
                      {activePoint.corrSp.toFixed(2)}
                    </span>
                  </span>
                </div>
              </div>
              <span className="font-label text-label-sm text-text-muted tabular-nums">Zero Line = 0.00</span>
            </div>

            <div className="w-full select-none">
              <svg
                width={svgWidth}
                height={corrH}
                className="block overflow-visible cursor-crosshair"
                onMouseMove={handleMouseMove}
                onMouseLeave={() => setHoverIdx(null)}
              >
                <line x1={0} y1={20} x2={plotW} y2={20} stroke="#2A2E39" strokeWidth="1" />
                <line x1={0} y1={64} x2={plotW} y2={64} stroke="#8A8D98" strokeWidth="1" strokeDasharray="4 4" />
                <line x1={0} y1={108} x2={plotW} y2={108} stroke="#2A2E39" strokeWidth="1" />

                {showSeries.sp500 && (
                  <path d={corrSpPath} fill="none" stroke="#00B894" strokeWidth="1.8" strokeLinejoin="round" />
                )}
                {showSeries.gld && (
                  <path d={corrGldPath} fill="none" stroke="#257DE0" strokeWidth="1.8" strokeLinejoin="round" />
                )}

                <g fill="#8A8D98" fontFamily="Inter, sans-serif" fontSize="11" textAnchor="start">
                  <text x={plotW + 8} y={24}>+0.80</text>
                  <text x={plotW + 8} y={68}>0.00</text>
                  <text x={plotW + 8} y={112}>-0.60</text>
                </g>

                {snapX !== null && (
                  <g>
                    <line x1={snapX} y1={5} x2={snapX} y2={120} stroke="#8A8D98" strokeWidth="1" strokeDasharray="3 3" />
                    {showSeries.sp500 && (
                      <circle cx={snapX} cy={yCorr(activePoint.corrSp)} r="3.5" fill="#00B894" stroke="#131722" strokeWidth="1.5" />
                    )}
                    {showSeries.gld && (
                      <circle cx={snapX} cy={yCorr(activePoint.corrGld)} r="3.5" fill="#257DE0" stroke="#131722" strokeWidth="1.5" />
                    )}
                  </g>
                )}
              </svg>
            </div>
          </div>
        </section>

        {/* Right Scorecard & Watchlist Sidebar */}
        <aside
          aria-label="Scorecard and Watchlist"
          className="lg:col-span-4 xl:col-span-3 bg-dark-surface-container flex flex-col divide-y divide-border-subtle"
        >
          {/* Live Decision Verdict Card */}
          <div className="p-md">
            <article className="bg-dark-surface border border-border-subtle rounded-md p-md">
              <header className="flex items-center justify-between mb-xs">
                <h2 className="font-label text-label-sm text-text-muted">Live Decision Verdict</h2>
                <span
                  className={`font-label text-label-sm px-xs py-xs rounded-sm whitespace-nowrap ${
                    selectedStance === 'buy' && !evaluatedChecks.buyWithinLimit
                      ? 'bg-negative-container text-negative'
                      : selectedStance === 'hold' && !evaluatedChecks.holdWithinLimit
                        ? 'bg-negative-container text-negative'
                        : 'bg-positive-container text-positive'
                  }`}
                >
                  {selectedStance === evaluatedChecks.recommendedStance
                    ? 'RECOMMENDED'
                    : selectedStance === 'buy' && !evaluatedChecks.buyWithinLimit
                      ? 'OVER LIMIT'
                      : selectedStance === 'hold' && !evaluatedChecks.holdWithinLimit
                        ? 'OVER LIMIT'
                        : 'WITHIN LIMIT'}
                </span>
              </header>
              <div className="mb-sm">
                <p className="font-headline text-headline-md text-text-primary tabular-nums">
                  {activeSim.verdictLabel}
                </p>
                <p className="font-body text-body-sm text-text-muted mt-xs">
                  {activeSim.description}
                </p>
              </div>
              <footer className="flex items-center gap-xs pt-sm border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => onSelectStance(selectedStance === 'sell' ? 'hold' : 'sell')}
                  className={`flex-1 px-sm py-xs rounded-sm border font-label text-label-sm transition-colors duration-state-change cursor-pointer tabular-nums whitespace-nowrap ${
                    selectedStance === 'sell'
                      ? 'border-primary bg-dark-surface-elevated text-text-primary'
                      : 'border-border-subtle bg-dark-surface-container text-text-muted hover:text-text-primary hover:border-border-strong'
                  }`}
                >
                  SELL (0% BTC)
                </button>
                <button
                  type="button"
                  onClick={() => onSelectStance(selectedStance === 'buy' ? 'hold' : 'buy')}
                  className={`flex-1 px-sm py-xs rounded-sm border font-label text-label-sm transition-colors duration-state-change cursor-pointer tabular-nums whitespace-nowrap ${
                    selectedStance === 'buy'
                      ? 'border-primary bg-dark-surface-elevated text-text-primary'
                      : 'border-border-subtle bg-dark-surface-container text-text-muted hover:text-text-primary hover:border-border-strong'
                  }`}
                >
                  BUY (6% BTC)
                </button>
              </footer>
            </article>
          </div>

          {/* 4-Check Pass/Fail Matrix */}
          <div className="p-md">
            <div className="flex items-center justify-between mb-sm">
              <h2 className="font-label text-label-md text-text-primary">4-Check Pass/Fail Matrix</h2>
              <span className="font-label text-label-sm text-text-muted tabular-nums">
                {evaluatedChecks.passingCount} / 4 PASS
              </span>
            </div>
            <div className="border border-border-subtle rounded-sm overflow-hidden bg-dark-surface">
              <table className="w-full text-left border-collapse">
                <tbody className="divide-y divide-border-subtle">
                  {[
                    {
                      id: 'check1' as TabId,
                      title: '1. Normal Days',
                      metric: liveAnalytics
                        ? `ρ(SPX) ${liveAnalytics.test.rhoSpx.toFixed(2)} vs GLD ${liveAnalytics.test.rhoGld.toFixed(2)} (gap ≤ +${policy.maxRhoMargin.toFixed(2)})`
                        : `ρ(SPX) +0.39 vs GLD +0.10 (gap ≤ +${policy.maxRhoMargin.toFixed(2)})`,
                      badge: evaluatedChecks.check1OverallPass ? 'PASS' : 'FAIL',
                      positive: evaluatedChecks.check1OverallPass,
                    },
                    {
                      id: 'check2' as TabId,
                      title: '2. Crash Days',
                      metric: `Crash avg vs floor ≥ ${policy.minCrisisBtcPct.toFixed(0)}%`,
                      badge: evaluatedChecks.check2OverallPass ? 'PASS' : 'FAIL',
                      positive: evaluatedChecks.check2OverallPass,
                    },
                    {
                      id: 'check3' as TabId,
                      title: '3. Timing (ARIMAX)',
                      metric: `DM p = 0.024 (α = ${policy.dmAlpha.toFixed(2)})`,
                      badge: evaluatedChecks.check3Pass ? 'PASS' : 'FAIL',
                      positive: evaluatedChecks.check3Pass,
                    },
                    {
                      id: 'check4' as TabId,
                      title: '4. Portfolio Impact',
                      metric: `HOLD +0.74 pp vs ≤ ${policy.maxDdTolerancePp.toFixed(2)} pp`,
                      badge: evaluatedChecks.holdWithinLimit ? 'LIMIT OK' : 'BREACH',
                      positive: evaluatedChecks.holdWithinLimit,
                    },
                  ].map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => onNavigateTab(row.id)}
                      className="hover:bg-dark-surface-elevated transition-colors duration-state-change cursor-pointer"
                    >
                      <td className="px-sm py-sm">
                        <div className="font-body text-body-sm text-text-primary">{row.title}</div>
                        <div className="font-label text-label-sm text-text-muted tabular-nums">
                          {row.metric}
                        </div>
                      </td>
                      <td className="px-sm py-sm text-right">
                        <span
                          className={`font-label text-label-sm px-xs py-xs rounded-sm whitespace-nowrap ${
                            row.positive
                              ? 'bg-positive-container text-positive'
                              : 'bg-negative-container text-negative'
                          }`}
                        >
                          {row.badge}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Asset Watchlist */}
          <div className="p-md flex-1">
            <div className="flex items-center justify-between mb-sm">
              <h2 className="font-label text-label-md text-text-primary">Asset Watchlist</h2>
              <span className="font-label text-label-sm text-text-muted">Ann. Volatility</span>
            </div>
            <div className="border border-border-subtle rounded-sm overflow-hidden bg-dark-surface">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border-subtle bg-dark-surface-container">
                    <th scope="col" className="px-sm py-xs text-text-muted font-label text-label-sm">
                      Ticker
                    </th>
                    <th scope="col" className="px-sm py-xs text-text-muted font-label text-label-sm">
                      Name
                    </th>
                    <th scope="col" className="px-sm py-xs text-right text-text-muted font-label text-label-sm">
                      Vol %
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle tabular-nums">
                  {WATCHLIST_ASSETS.map((item) => (
                    <tr
                      key={item.ticker}
                      className="hover:bg-dark-surface-elevated transition-colors duration-state-change"
                    >
                      <td className="px-sm py-xs whitespace-nowrap font-mono text-mono-sm">
                        <span className={item.tickerClass}>{item.ticker}</span>
                      </td>
                      <td className="px-sm py-xs font-body text-body-sm text-text-muted">
                        {item.name}
                      </td>
                      <td className="px-sm py-xs text-right font-body text-body-sm">
                        <span className={item.volClass ?? 'text-text-primary'}>{item.vol}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </aside>
      </main>

      {/* Bottom Monte Carlo Strategy Tester Strip */}
      <section aria-label="Monte Carlo Simulation Strip" className="bg-dark-surface-container px-md py-md">
        <div className="flex flex-wrap items-center justify-between gap-sm mb-sm">
          <div className="flex flex-wrap items-center gap-md">
            <h2 className="font-title text-title-sm text-text-primary">
              10,000 Simulated Futures ({tradingDays} Trading Days to {formattedMeetingDate})
            </h2>
            <span className="font-label text-label-sm text-text-muted">
              Block-Bootstrap Strategy Tester
            </span>
          </div>

          <div className="inline-flex items-center gap-xs px-sm py-xs rounded-sm bg-positive-container border border-border-subtle whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-positive" aria-hidden="true" />
            <span className="font-label text-label-sm text-text-muted">Nov 2026 Live Reality Check:</span>
            <span className="font-label text-label-sm text-positive">Inside 90% Band</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-md items-stretch">
          {(['sell', 'hold', 'buy'] as StanceId[]).map((id) => {
            const sim = STANCE_SIMULATIONS[id];
            const isSelected = selectedStance === id;
            return (
              <article
                key={id}
                onClick={() => onSelectStance(id)}
                className={`bg-dark-surface border rounded-md p-md flex flex-col justify-between transition-colors duration-state-change cursor-pointer ${
                  isSelected ? 'border-primary' : 'border-border-subtle hover:border-border-strong'
                }`}
              >
                <header className="flex items-center justify-between mb-sm">
                  <h3 className="font-label text-label-md text-text-primary">{sim.title}</h3>
                  {id === 'hold' ? (
                    <span className="font-label text-label-sm px-xs py-xs rounded-sm bg-positive-container text-positive whitespace-nowrap">
                      ACTIVE VERDICT
                    </span>
                  ) : (
                    <span className="font-label text-label-sm text-text-muted">{sim.subtitle}</span>
                  )}
                </header>
                <div className="grid grid-cols-3 gap-sm pt-sm border-t border-border-subtle tabular-nums">
                  <div>
                    <div className="font-label text-label-sm text-text-muted">Worst 5%</div>
                    <div className="font-body text-body-md font-semibold text-negative">{sim.worst5}</div>
                  </div>
                  <div>
                    <div className="font-label text-label-sm text-text-muted">Median</div>
                    <div className="font-body text-body-md font-semibold text-positive">{sim.median}</div>
                  </div>
                  <div>
                    <div className="font-label text-label-sm text-text-muted">Best 5%</div>
                    <div className="font-body text-body-md font-semibold text-positive">{sim.best5}</div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
