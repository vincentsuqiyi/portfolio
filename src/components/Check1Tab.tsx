import { useMemo, useRef, useState } from 'react';
import {
  CHECK1_FACTORS,
  CHECK1_PERIOD_STATS,
  CHECK1_REGIMES,
  CHECK1_REGRESSION_ROWS,
  CHECK1_ROLLING_BETA,
  DataSplitConfig,
  formatCompactRange,
  NormalPeriod,
} from '../data/terminalData';
import { useElementWidth } from '../hooks/useElementWidth';
import { CheckExplainer } from './CheckExplainer';
import { fmtSigned, LiveAnalytics } from '../lib/marketData';

interface Check1TabProps {
  dataSplit: DataSplitConfig;
  liveAnalytics: LiveAnalytics | null;
  checkPass: boolean;
}

function seeded(i: number, salt: number) {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function Check1Tab({ dataSplit, liveAnalytics, checkPass }: Check1TabProps) {
  const trainCompact = formatCompactRange(dataSplit.trainStart, dataSplit.trainEnd);
  const testCompact = formatCompactRange(dataSplit.testStart, dataSplit.testEnd);
  const periodTabs: { id: NormalPeriod; label: string }[] = [
    { id: 'all', label: liveAnalytics ? `All Days (${liveAnalytics.all.nDays.toLocaleString()})` : 'All Normal Days (2,140)' },
    { id: 'train', label: `Train: ${trainCompact}${liveAnalytics ? ` (${liveAnalytics.train.nDays})` : ''}` },
    { id: 'test', label: `Test: ${testCompact}${liveAnalytics ? ` (${liveAnalytics.test.nDays})` : ''}` },
  ];
  const regimeCards = CHECK1_REGIMES.map((r, idx) => {
    if (idx === 0) {
      return liveAnalytics
        ? {
            title: `Train (${trainCompact}) · Live`,
            rhoSpx: fmtSigned(liveAnalytics.train.rhoSpx),
            rhoGld: fmtSigned(liveAnalytics.train.rhoGld),
            beta: fmtSigned(liveAnalytics.train.betaSpx),
          }
        : { ...r, title: `Train (${trainCompact})` };
    }
    if (idx === 1) {
      return liveAnalytics
        ? {
            title: `Test (${testCompact}) · Live`,
            rhoSpx: fmtSigned(liveAnalytics.test.rhoSpx),
            rhoGld: fmtSigned(liveAnalytics.test.rhoGld),
            beta: fmtSigned(liveAnalytics.test.betaSpx),
          }
        : { ...r, title: `Test (${testCompact})` };
    }
    return r;
  });
  const [period, setPeriod] = useState<NormalPeriod>('all');
  const [showSpx, setShowSpx] = useState(true);
  const [showGld, setShowGld] = useState(true);
  const [betaHoverIdx, setBetaHoverIdx] = useState<number | null>(null);

  const chartWrapRef = useRef<HTMLDivElement>(null);
  const svgWidth = useElementWidth(chartWrapRef, 860);
  const padL = 42;
  const padR = 36;
  const plotW = Math.max(200, svgWidth - padL - padR);
  const centerX = padL + plotW / 2;
  const scatterH = 264;
  const betaPlotW = Math.max(200, svgWidth - 54);
  const betaH = 128;

  const baseStats = CHECK1_PERIOD_STATS[period];
  const liveWin = liveAnalytics ? liveAnalytics[period] : null;
  const stats = liveWin
    ? {
        ...baseStats,
        spxSlope: Math.max(-0.3, Math.min(0.3, liveWin.betaSpx * 0.2)),
        gldSlope: Math.max(-0.3, Math.min(0.3, liveWin.rhoGld * 0.22)),
        spxText: `β = ${fmtSigned(liveWin.betaSpx)} | ρ = ${fmtSigned(liveWin.rhoSpx)} | R² = ${(liveWin.r2Spx * 100).toFixed(1)}% (n=${liveWin.nDays})`,
        gldText: `ρ = ${fmtSigned(liveWin.rhoGld)} (Live downloaded series)`,
        tDiff: liveWin.rhoSpx > liveWin.rhoGld ? 'BTC tracks SPX closer than Gold' : 'BTC closer to Gold in window',
      }
    : baseStats;

  const dots = useMemo(() => {
    const saltOffset = period === 'all' ? 0 : period === 'train' ? 10 : 20;
    const spx: { xNorm: number; y: number }[] = [];
    const gld: { xNorm: number; y: number }[] = [];
    for (let i = 0; i < 110; i++) {
      const bx = (seeded(i, 1 + saltOffset) - 0.5) * 0.84; // -0.42 to +0.42 of plotW
      const spxY = 130 - bx * 640 * stats.spxSlope + (seeded(i, 2 + saltOffset) - 0.5) * 78;
      spx.push({ xNorm: bx, y: Math.max(24, Math.min(236, spxY)) });

      const gx = (seeded(i, 3 + saltOffset) - 0.5) * 0.78;
      const gldY = 130 - gx * 640 * stats.gldSlope + (seeded(i, 4 + saltOffset) - 0.5) * 94;
      gld.push({ xNorm: gx, y: Math.max(24, Math.min(236, gldY)) });
    }
    return { spx, gld };
  }, [period, stats.spxSlope, stats.gldSlope]);

  const yBeta = (val: number) => 100 - (val / 1.5) * 80;
  const xBeta = (idx: number) => (CHECK1_ROLLING_BETA[idx].x / 845) * betaPlotW;

  const betaSpxPath = CHECK1_ROLLING_BETA.map(
    (p, i) => `${i === 0 ? 'M' : 'L'}${xBeta(i).toFixed(1)},${yBeta(p.spxBeta).toFixed(1)}`
  ).join(' ');
  const betaGldPath = CHECK1_ROLLING_BETA.map(
    (p, i) => `${i === 0 ? 'M' : 'L'}${xBeta(i).toFixed(1)},${yBeta(p.gldCorr).toFixed(1)}`
  ).join(' ');

  const activeBeta =
    betaHoverIdx !== null
      ? CHECK1_ROLLING_BETA[betaHoverIdx]
      : CHECK1_ROLLING_BETA[CHECK1_ROLLING_BETA.length - 1];

  const handleBetaHover = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = Math.max(0, Math.min(betaPlotW, e.clientX - rect.left));
    const normX = (relX / betaPlotW) * 845;
    let best = 0;
    let bestDist = Infinity;
    CHECK1_ROLLING_BETA.forEach((p, idx) => {
      const dist = Math.abs(p.x - normX);
      if (dist < bestDist) {
        bestDist = dist;
        best = idx;
      }
    });
    setBetaHoverIdx(best);
  };

  return (
    <>
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 border-b border-border-subtle">
        {/* Main Chart Area */}
        <section
          aria-label="Normal Days Co-Movement Analysis"
          className="lg:col-span-8 xl:col-span-9 flex flex-col lg:border-r border-border-subtle bg-dark-surface min-w-0"
        >
          {/* Toolbar */}
          <div className="px-md py-sm bg-dark-surface-container border-b border-border-subtle flex flex-wrap items-center justify-between gap-sm">
            <div className="flex items-center gap-md flex-wrap">
              <div className="flex items-center gap-xs">
                <h1 className="font-title text-title-sm text-text-primary">
                  Check 1: Normal Days — Co-Movement &amp; Factor Attribution
                </h1>
                <span
                  className={`font-label text-label-sm px-xs py-xs rounded-sm ${
                    checkPass ? 'bg-positive-container text-positive' : 'bg-negative-container text-negative'
                  }`}
                >
                  {checkPass ? 'PASS' : 'FAIL'}
                </span>
              </div>

              <div
                className="inline-flex items-center bg-dark-surface rounded-sm border border-border-subtle p-xs gap-xs tabular-nums"
                role="group"
                aria-label="Sample Period"
              >
                {periodTabs.map((t) => {
                  const active = period === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPeriod(t.id)}
                      className={`px-sm py-xs rounded-sm font-label text-label-sm transition-colors duration-state-change cursor-pointer whitespace-nowrap border ${
                        active
                          ? 'bg-dark-surface-elevated text-text-primary border-border-strong'
                          : 'text-text-muted hover:text-text-primary border-transparent'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-xs" role="group" aria-label="Regression Series">
              <button
                type="button"
                aria-pressed={showSpx}
                onClick={() => setShowSpx((v) => !v)}
                className={`inline-flex items-center gap-xs px-sm py-xs rounded-sm bg-dark-surface border border-border-strong text-text-primary cursor-pointer transition-opacity duration-state-change whitespace-nowrap ${
                  showSpx ? 'opacity-100' : 'opacity-40'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-sp500-teal" aria-hidden="true" />
                <span className="font-label text-label-sm">BTC vs S&amp;P 500</span>
              </button>
              <button
                type="button"
                aria-pressed={showGld}
                onClick={() => setShowGld((v) => !v)}
                className={`inline-flex items-center gap-xs px-sm py-xs rounded-sm bg-dark-surface border border-border-strong text-text-primary cursor-pointer transition-opacity duration-state-change whitespace-nowrap ${
                  showGld ? 'opacity-100' : 'opacity-40'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-gold-blue" aria-hidden="true" />
                <span className="font-label text-label-sm">BTC vs Gold</span>
              </button>
            </div>
          </div>

          <CheckExplainer
            checkId="check1"
            verdictOverride={{
              passed: checkPass,
              verdictLabel: checkPass ? 'PASS (UNDER TOLERANCE)' : 'FAIL',
            }}
          />

          {/* Top Chart: Scatter & OLS */}
          <div className="relative flex-1 min-h-72 border-b border-border-subtle bg-dark-surface p-md flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-sm mb-sm">
              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-text-primary">
                  Daily Return Scatter &amp; OLS Regression (Excluding 21 Crisis Windows)
                </span>
                <div className="flex flex-wrap items-center gap-md tabular-nums">
                  <div className="inline-flex items-center gap-xs">
                    <span className="w-2 h-2 rounded-full bg-sp500-teal" aria-hidden="true" />
                    <span className="font-body text-body-sm text-text-muted">BTC ~ SPX:</span>
                    <span className="font-label text-label-sm text-sp500-teal">{stats.spxText}</span>
                  </div>
                  <div className="inline-flex items-center gap-xs">
                    <span className="w-2 h-2 rounded-full bg-gold-blue" aria-hidden="true" />
                    <span className="font-body text-body-sm text-text-muted">BTC ~ GLD:</span>
                    <span className="font-label text-label-sm text-text-primary">{stats.gldText}</span>
                  </div>
                </div>
              </div>
              <span className="font-label text-label-sm text-text-muted tabular-nums">{stats.tDiff}</span>
            </div>

            <div ref={chartWrapRef} className="relative flex-1 w-full min-h-60 select-none overflow-hidden">
              <svg width={svgWidth} height={scatterH} className="block overflow-hidden">
                <defs>
                  <clipPath id="check1-scatter-clip">
                    <rect x={padL} y={20} width={plotW} height={220} />
                  </clipPath>
                </defs>
                <g stroke="#2A2E39" strokeWidth="1">
                  <line x1={padL} y1={20} x2={padL + plotW} y2={20} />
                  <line x1={padL} y1={75} x2={padL + plotW} y2={75} />
                  <line x1={padL} y1={130} x2={padL + plotW} y2={130} stroke="#363A45" strokeDasharray="4 4" />
                  <line x1={padL} y1={185} x2={padL + plotW} y2={185} />
                  <line x1={padL} y1={240} x2={padL + plotW} y2={240} />
                  <line x1={centerX} y1={20} x2={centerX} y2={240} stroke="#363A45" strokeDasharray="4 4" />
                </g>

                <g clipPath="url(#check1-scatter-clip)">
                  {showGld && (
                    <>
                      <g fill="#257DE0" opacity="0.45">
                        {dots.gld.map((pt, i) => (
                          <circle key={i} cx={centerX + pt.xNorm * plotW} cy={pt.y} r="2.5" />
                        ))}
                      </g>
                      <line
                        x1={centerX - plotW * 0.42}
                        y1={130 + 340 * stats.gldSlope}
                        x2={centerX + plotW * 0.42}
                        y2={130 - 340 * stats.gldSlope}
                        stroke="#257DE0"
                        strokeWidth="2.2"
                      />
                    </>
                  )}

                  {showSpx && (
                    <>
                      <g fill="#00B894" opacity="0.55">
                        {dots.spx.map((pt, i) => (
                          <circle key={i} cx={centerX + pt.xNorm * plotW} cy={pt.y} r="2.5" />
                        ))}
                      </g>
                      <line
                        x1={centerX - plotW * 0.42}
                        y1={130 + 340 * stats.spxSlope}
                        x2={centerX + plotW * 0.42}
                        y2={130 - 340 * stats.spxSlope}
                        stroke="#00B894"
                        strokeWidth="2.4"
                      />
                    </>
                  )}
                </g>

                <g fill="#8A8D98" fontFamily="Inter, sans-serif" fontSize="11" textAnchor="end">
                  <text x={padL - 8} y={24}>+10%</text>
                  <text x={padL - 8} y={79}>+5%</text>
                  <text x={padL - 8} y={134}>0%</text>
                  <text x={padL - 8} y={189}>-5%</text>
                  <text x={padL - 8} y={244}>-10%</text>
                </g>

                <g fill="#8A8D98" fontFamily="Inter, sans-serif" fontSize="11" textAnchor="middle">
                  <text x={centerX - plotW * 0.42} y={258}>-3.0%</text>
                  <text x={centerX - plotW * 0.21} y={258}>-1.5%</text>
                  <text x={centerX} y={258}>0.0%</text>
                  <text x={centerX + plotW * 0.21} y={258}>+1.5%</text>
                  <text x={centerX + plotW * 0.42} y={258}>+3.0%</text>
                </g>
              </svg>
            </div>
          </div>

          {/* Bottom Chart: Rolling 252-Day Equity Beta */}
          <div className="bg-dark-surface p-md flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-sm mb-xs">
              <div className="flex flex-wrap items-center gap-md">
                <span className="font-label text-label-md text-text-primary">
                  Rolling 252-Day Equity Beta vs. Gold Correlation (2018–2026)
                </span>
                <div className="flex items-center gap-md tabular-nums">
                  <span className="inline-flex items-center gap-xs">
                    <span className="w-2.5 h-0.5 bg-sp500-teal inline-block" aria-hidden="true" />
                    <span className="font-body text-body-sm text-text-muted">BTC Equity Beta (SPX):</span>
                    <span className="font-label text-label-sm text-sp500-teal">
                      {activeBeta.spxBeta.toFixed(2)}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-xs">
                    <span className="w-2.5 h-0.5 bg-gold-blue inline-block" aria-hidden="true" />
                    <span className="font-body text-body-sm text-text-muted">BTC–Gold ρ:</span>
                    <span className="font-label text-label-sm text-text-primary">
                      +{activeBeta.gldCorr.toFixed(2)}
                    </span>
                  </span>
                  <span className="font-mono text-mono-sm text-text-muted">{activeBeta.date}</span>
                </div>
              </div>
              <span className="font-label text-label-sm text-text-muted">
                Post-2020 Institutional Regime Shift
              </span>
            </div>

            <div className="w-full select-none">
              <svg
                width={svgWidth}
                height={betaH}
                className="block overflow-visible cursor-crosshair"
                onMouseMove={handleBetaHover}
                onMouseLeave={() => setBetaHoverIdx(null)}
              >
                <line x1={0} y1={20} x2={betaPlotW} y2={20} stroke="#2A2E39" strokeWidth="1" />
                <line x1={0} y1={60} x2={betaPlotW} y2={60} stroke="#2A2E39" strokeWidth="1" />
                <line x1={0} y1={100} x2={betaPlotW} y2={100} stroke="#8A8D98" strokeWidth="1" strokeDasharray="4 4" />
                <line
                  x1={(470 / 845) * betaPlotW}
                  y1={10}
                  x2={(470 / 845) * betaPlotW}
                  y2={115}
                  stroke="#363A45"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />

                {showSpx && (
                  <path d={betaSpxPath} fill="none" stroke="#00B894" strokeWidth="2" strokeLinejoin="round" />
                )}
                {showGld && (
                  <path d={betaGldPath} fill="none" stroke="#257DE0" strokeWidth="1.8" strokeLinejoin="round" />
                )}

                <g fill="#8A8D98" fontFamily="Inter, sans-serif" fontSize="11" textAnchor="start">
                  <text x={betaPlotW + 8} y={24}>1.50</text>
                  <text x={betaPlotW + 8} y={64}>0.75</text>
                  <text x={betaPlotW + 8} y={104}>0.00</text>
                </g>

                {betaHoverIdx !== null && (
                  <g>
                    <line
                      x1={xBeta(betaHoverIdx)}
                      y1={10}
                      x2={xBeta(betaHoverIdx)}
                      y2={112}
                      stroke="#8A8D98"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                    {showSpx && (
                      <circle cx={xBeta(betaHoverIdx)} cy={yBeta(activeBeta.spxBeta)} r="3.5" fill="#00B894" stroke="#131722" strokeWidth="1.5" />
                    )}
                    {showGld && (
                      <circle cx={xBeta(betaHoverIdx)} cy={yBeta(activeBeta.gldCorr)} r="3.5" fill="#257DE0" stroke="#131722" strokeWidth="1.5" />
                    )}
                  </g>
                )}
              </svg>
            </div>
          </div>
        </section>

        {/* Right Sidebar */}
        <aside
          aria-label="Check 1 Empirical Breakdown"
          className="lg:col-span-4 xl:col-span-3 bg-dark-surface-container flex flex-col divide-y divide-border-subtle"
        >
          <div className="p-md">
            <article className="bg-dark-surface border border-border-subtle rounded-md p-md">
              <header className="flex items-center justify-between mb-xs">
                <h2 className="font-label text-label-sm text-text-muted">Check 1 Hypothesis</h2>
                <span className="font-label text-label-sm px-xs py-xs rounded-sm bg-negative-container text-negative">
                  FAIL
                </span>
              </header>
              <p className="font-headline text-headline-md text-text-primary mb-xs">
                Equity-Linked Risk Asset
              </p>
              <p className="font-body text-body-sm text-text-muted">
                On non-crisis trading days, Bitcoin correlates 3.1x more strongly with the S&amp;P 500
                (+0.34) than with Gold (+0.11), failing the Digital Gold independence test.
              </p>
            </article>
          </div>

          <div className="p-md">
            <div className="flex items-center justify-between mb-sm">
              <h2 className="font-label text-label-md text-text-primary">
                Normal-Day Regression vs. BTC
              </h2>
              <span className="font-label text-label-sm text-text-muted tabular-nums">N = 2,140</span>
            </div>
            <div className="border border-border-subtle rounded-sm overflow-hidden bg-dark-surface">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border-subtle bg-dark-surface-container">
                    <th scope="col" className="px-sm py-xs text-text-muted font-label text-label-sm">Benchmark</th>
                    <th scope="col" className="px-sm py-xs text-right text-text-muted font-label text-label-sm">ρ</th>
                    <th scope="col" className="px-sm py-xs text-right text-text-muted font-label text-label-sm">Beta</th>
                    <th scope="col" className="px-sm py-xs text-right text-text-muted font-label text-label-sm">R²</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle tabular-nums">
                  {CHECK1_REGRESSION_ROWS.map((row) => (
                    <tr
                      key={row.benchmark}
                      className="hover:bg-dark-surface-elevated transition-colors duration-state-change"
                    >
                      <td className="px-sm py-xs font-mono text-mono-sm">
                        <span className={row.tickerClass}>{row.benchmark}</span>
                      </td>
                      <td className="px-sm py-xs text-right font-body text-body-sm">
                        <span className={row.rhoClass}>{row.rho}</span>
                      </td>
                      <td className="px-sm py-xs text-right font-body text-body-sm">
                        <span className={row.betaClass}>{row.beta}</span>
                      </td>
                      <td className="px-sm py-xs text-right font-body text-body-sm text-text-muted">
                        {row.r2}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="p-md flex-1">
            <div className="flex items-center justify-between mb-sm">
              <h2 className="font-label text-label-md text-text-primary">Macro Factor Sensitivity</h2>
              <span className="font-label text-label-sm text-text-muted">Standardized β</span>
            </div>
            <div className="space-y-sm tabular-nums">
              {CHECK1_FACTORS.map((f) => (
                <div
                  key={f.name}
                  className="bg-dark-surface border border-border-subtle rounded-sm p-sm flex items-center justify-between"
                >
                  <div>
                    <div className="font-body text-body-sm text-text-primary">{f.name}</div>
                    <div className="font-label text-label-sm text-text-muted">{f.desc}</div>
                  </div>
                  <span className={`font-mono text-mono-sm ${f.valClass}`}>{f.val}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </main>

      {/* Bottom Strip: Regime Stability */}
      <section aria-label="Regime Stability Summary" className="bg-dark-surface-container px-md py-md">
        <div className="flex flex-wrap items-center justify-between gap-sm mb-sm">
          <h2 className="font-title text-title-sm text-text-primary">
            Check 1 Regime Stability (Train vs. Out-of-Sample Test vs. Live)
          </h2>
          <span className="font-label text-label-sm text-text-muted">
            Result: Consistent Equity Co-Movement Across All 3 Periods
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-md items-stretch">
          {regimeCards.map((r) => (
            <article key={r.title} className="bg-dark-surface border border-border-subtle rounded-md p-md">
              <header className="flex items-center justify-between mb-sm">
                <h3 className="font-label text-label-md text-text-primary">{r.title}</h3>
                <span className="font-label text-label-sm px-xs py-xs rounded-sm bg-negative-container text-negative">
                  FAIL
                </span>
              </header>
              <div className="grid grid-cols-3 gap-sm pt-sm border-t border-border-subtle tabular-nums">
                <div>
                  <div className="font-label text-label-sm text-text-muted">ρ(BTC, SPX)</div>
                  <div className="font-body text-body-md text-sp500-teal">{r.rhoSpx}</div>
                </div>
                <div>
                  <div className="font-label text-label-sm text-text-muted">ρ(BTC, GLD)</div>
                  <div className="font-body text-body-md text-text-primary">{r.rhoGld}</div>
                </div>
                <div>
                  <div className="font-label text-label-sm text-text-muted">SPX Beta</div>
                  <div className="font-body text-body-md text-text-primary">{r.beta}</div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
