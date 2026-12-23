import { useMemo, useRef, useState } from 'react';
import {
  CHECK3_COEFFICIENTS,
  CHECK3_DIAGNOSTICS,
  CHECK3_MODELS,
  DataSplitConfig,
  formatCompactRange,
  formatShortRange,
  ModelSpec,
} from '../data/terminalData';
import { useElementWidth } from '../hooks/useElementWidth';
import { CheckExplainer } from './CheckExplainer';

interface Check3TabProps {
  dataSplit: DataSplitConfig;
  checkPass: boolean;
}

const MODEL_KEYS: ModelSpec[] = ['arimax', 'arima', 'static'];

const CI_UPPER = [
  [0, 215],
  [140, 185],
  [280, 152],
  [420, 118],
  [560, 82],
  [700, 52],
  [845, 28],
];
const CI_LOWER = [
  [845, 92],
  [700, 108],
  [560, 132],
  [420, 162],
  [280, 188],
  [140, 210],
  [0, 215],
];

export function Check3Tab({ dataSplit, checkPass }: Check3TabProps) {
  const testShortRange = formatShortRange(dataSplit.testStart, dataSplit.testEnd);
  const testCompact = formatCompactRange(dataSplit.testStart, dataSplit.testEnd);
  const [model, setModel] = useState<ModelSpec>('arimax');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [resHoverIdx, setResHoverIdx] = useState<number | null>(null);

  const chartWrapRef = useRef<HTMLDivElement>(null);
  const svgWidth = useElementWidth(chartWrapRef, 860);
  const plotW = Math.max(200, svgWidth - 54);
  const mainH = 264;
  const resH = 128;

  const activeSpec = CHECK3_MODELS[model];
  const staticSpec = CHECK3_MODELS.static;

  const xScale = (x: number) => (x / 845) * plotW;

  const activePath = activeSpec.points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${xScale(p.x).toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
  const staticPath = staticSpec.points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${xScale(p.x).toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
  const ciPolygon = [...CI_UPPER, ...CI_LOWER]
    .map(([x, y]) => `${xScale(x).toFixed(1)},${y}`)
    .join(' ');

  const residuals = useMemo(() => {
    const arr: number[] = [];
    for (let i = 0; i < 64; i++) {
      arr.push(Math.sin(i * 7.31) * Math.cos(i * 2.17) * 1.45);
    }
    return arr;
  }, []);

  const resSlot = plotW / residuals.length;
  const resBarW = Math.max(3, resSlot - 4);

  const handleMainHover = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = Math.max(0, Math.min(plotW, e.clientX - rect.left));
    const normX = (relX / plotW) * 845;
    let best = 0;
    let bestDist = Infinity;
    activeSpec.points.forEach((p, idx) => {
      const dist = Math.abs(p.x - normX);
      if (dist < bestDist) {
        bestDist = dist;
        best = idx;
      }
    });
    setHoverIdx(best);
  };

  const activePt = hoverIdx !== null ? activeSpec.points[hoverIdx] : null;

  return (
    <>
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 border-b border-border-subtle">
        {/* Main Chart Area */}
        <section
          aria-label="ARIMAX Timing Diagnostics"
          className="lg:col-span-8 xl:col-span-9 flex flex-col lg:border-r border-border-subtle bg-dark-surface min-w-0"
        >
          {/* Toolbar */}
          <div className="px-md py-sm bg-dark-surface-container border-b border-border-subtle flex flex-wrap items-center justify-between gap-sm">
            <div className="flex items-center gap-md flex-wrap">
              <div className="flex items-center gap-xs">
                <h1 className="font-title text-title-sm text-text-primary">
                  Check 3: Timing — ARIMAX(1,1,1) Exogenous Model Diagnostics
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
                aria-label="Model Specification"
              >
                {MODEL_KEYS.map((key) => {
                  const active = model === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setModel(key)}
                      className={`px-sm py-xs rounded-sm font-label text-label-sm transition-colors duration-state-change cursor-pointer whitespace-nowrap border ${
                        active
                          ? 'bg-dark-surface-elevated text-text-primary border-border-strong'
                          : 'text-text-muted hover:text-text-primary border-transparent'
                      }`}
                    >
                      {CHECK3_MODELS[key].name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-xs">
              <span className="inline-flex items-center gap-xs px-sm py-xs rounded-sm bg-dark-surface border border-border-subtle text-text-primary whitespace-nowrap">
                <span className="w-2.5 h-2.5 rounded-full bg-primary" aria-hidden="true" />
                <span className="font-label text-label-sm">ARIMAX Signal</span>
              </span>
              <span className="inline-flex items-center gap-xs px-sm py-xs rounded-sm bg-dark-surface border border-border-subtle text-text-primary whitespace-nowrap">
                <span className="w-2.5 h-2.5 rounded-full bg-btc-orange" aria-hidden="true" />
                <span className="font-label text-label-sm">Static 4% BTC</span>
              </span>
            </div>
          </div>

          <CheckExplainer
            checkId="check3"
            verdictOverride={{
              passed: checkPass,
              verdictLabel: checkPass ? 'PASS (ALPHA MET)' : 'FAIL (ABOVE ALPHA)',
            }}
          />

          {/* Top Chart: OOS Cumulative Value */}
          <div className="relative flex-1 min-h-72 border-b border-border-subtle bg-dark-surface p-md flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-sm mb-sm">
              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-text-primary">
                  Out-of-Sample Cumulative Endowment Sleeve (Test: {testShortRange})
                </span>
                <div className="flex flex-wrap items-center gap-md tabular-nums">
                  <div className="inline-flex items-center gap-xs">
                    <span className="w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
                    <span className="font-body text-body-sm text-text-muted">Active Model:</span>
                    <span className="font-label text-label-sm text-positive">{activeSpec.stat}</span>
                  </div>
                  <div className="inline-flex items-center gap-xs">
                    <span className="w-2 h-2 rounded-full bg-btc-orange" aria-hidden="true" />
                    <span className="font-body text-body-sm text-text-muted">Static 4% Benchmark:</span>
                    <span className="font-label text-label-sm text-text-primary">+39.2% | Sharpe 0.96</span>
                  </div>
                </div>
              </div>
              <span className="font-label text-label-sm text-text-muted tabular-nums">95% CI Band Shaded</span>
            </div>

            <div ref={chartWrapRef} className="relative flex-1 w-full min-h-60 select-none">
              <svg
                width={svgWidth}
                height={mainH}
                className="block overflow-visible cursor-crosshair"
                onMouseMove={handleMainHover}
                onMouseLeave={() => setHoverIdx(null)}
              >
                <g stroke="#2A2E39" strokeWidth="1">
                  {[30, 80, 130, 180, 230].map((y) => (
                    <line key={y} x1={0} y1={y} x2={plotW} y2={y} />
                  ))}
                </g>

                {/* De-risking Regime Windows */}
                <g opacity="0.12">
                  <rect x={xScale(190)} y={15} width={xScale(48)} height={225} fill="#2962FF" />
                  <rect x={xScale(430)} y={15} width={xScale(42)} height={225} fill="#2962FF" />
                  <rect x={xScale(640)} y={15} width={xScale(38)} height={225} fill="#2962FF" />
                </g>

                {/* Live Nov 2026 Divider */}
                <line
                  x1={xScale(785)}
                  y1={15}
                  x2={xScale(785)}
                  y2={240}
                  stroke="#18A089"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />

                <polygon points={ciPolygon} fill="#2962FF" opacity="0.14" />

                <path d={staticPath} fill="none" stroke="#F47230" strokeWidth="2" strokeLinejoin="round" />
                <path d={activePath} fill="none" stroke="#2962FF" strokeWidth="2.4" strokeLinejoin="round" />

                <g fill="#8A8D98" fontFamily="Inter, sans-serif" fontSize="11" textAnchor="start">
                  <text x={plotW + 8} y={34}>+60%</text>
                  <text x={plotW + 8} y={84}>+40%</text>
                  <text x={plotW + 8} y={134}>+25%</text>
                  <text x={plotW + 8} y={184}>+10%</text>
                  <text x={plotW + 8} y={234}>0%</text>
                </g>

                <g fill="#8A8D98" fontFamily="Inter, sans-serif" fontSize="11" textAnchor="middle">
                  {[
                    [40, 'Jan 23'],
                    [190, 'Oct 23'],
                    [340, 'Jun 24'],
                    [490, 'Feb 25'],
                    [640, 'Oct 25'],
                    [785, 'Nov 26'],
                  ].map(([x, lbl]) => (
                    <text key={lbl as string} x={xScale(x as number)} y={258}>
                      {lbl}
                    </text>
                  ))}
                </g>

                {activePt && (
                  <g>
                    <line
                      x1={xScale(activePt.x)}
                      y1={15}
                      x2={xScale(activePt.x)}
                      y2={240}
                      stroke="#8A8D98"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                    <circle cx={xScale(activePt.x)} cy={activePt.y} r="4" fill="#2962FF" stroke="#131722" strokeWidth="1.5" />
                    <circle
                      cx={xScale(activePt.x)}
                      cy={staticSpec.points[hoverIdx!].y}
                      r="4"
                      fill="#F47230"
                      stroke="#131722"
                      strokeWidth="1.5"
                    />
                  </g>
                )}
              </svg>

              {activePt && (
                <div
                  className="pointer-events-none absolute top-2 bg-dark-surface-container border border-border-strong rounded-sm px-sm py-xs tabular-nums z-20 min-w-40"
                  style={{ left: xScale(activePt.x) > plotW * 0.72 ? xScale(activePt.x) - 170 : xScale(activePt.x) + 12 }}
                >
                  <div className="font-mono text-mono-sm text-text-primary mb-xs">{activePt.date}</div>
                  <div className="flex justify-between gap-md font-label text-label-sm">
                    <span className="text-primary">Model</span>
                    <span className="text-positive">+{activePt.activeRet.toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between gap-md font-label text-label-sm">
                    <span className="text-btc-orange">Static 4%</span>
                    <span className="text-text-primary">+{activePt.staticRet.toFixed(1)}%</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Chart: Standardized Residuals */}
          <div className="bg-dark-surface p-md flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-sm mb-xs">
              <div className="flex flex-wrap items-center gap-md">
                <span className="font-label text-label-md text-text-primary">
                  Standardized Model Residuals (OOS White-Noise Check)
                </span>
                <div className="flex items-center gap-md tabular-nums font-body text-body-sm text-text-muted">
                  <span>
                    Ljung-Box Q(12): <span className="text-positive">12.4 (p = 0.41)</span>
                  </span>
                  <span>
                    DW Stat: <span className="text-text-primary">1.98</span>
                  </span>
                  {resHoverIdx !== null && (
                    <span className="font-mono text-mono-sm text-text-primary">
                      Obs #{resHoverIdx + 1}: {residuals[resHoverIdx] >= 0 ? '+' : ''}
                      {residuals[resHoverIdx].toFixed(2)}σ
                    </span>
                  )}
                </div>
              </div>
              <span className="font-label text-label-sm text-text-muted">±2σ Bands</span>
            </div>

            <div className="w-full select-none">
              <svg width={svgWidth} height={resH} className="block overflow-visible">
                <line x1={0} y1={22} x2={plotW} y2={22} stroke="#2A2E39" strokeWidth="1" strokeDasharray="3 3" />
                <line x1={0} y1={65} x2={plotW} y2={65} stroke="#8A8D98" strokeWidth="1" strokeDasharray="4 4" />
                <line x1={0} y1={108} x2={plotW} y2={108} stroke="#2A2E39" strokeWidth="1" strokeDasharray="3 3" />

                {residuals.map((val, i) => {
                  const h = Math.max(2, Math.abs(val) * 26);
                  return (
                    <rect
                      key={i}
                      x={i * resSlot + 1}
                      y={val >= 0 ? 65 - h : 65}
                      width={resBarW}
                      height={h}
                      rx="1"
                      fill={val >= 0 ? '#18A089' : '#F34D5A'}
                      opacity={resHoverIdx === i ? 1 : 0.82}
                      onMouseEnter={() => setResHoverIdx(i)}
                      onMouseLeave={() => setResHoverIdx(null)}
                      className="cursor-pointer"
                    />
                  );
                })}

                <g fill="#8A8D98" fontFamily="Inter, sans-serif" fontSize="11" textAnchor="start">
                  <text x={plotW + 8} y={26}>+2.0σ</text>
                  <text x={plotW + 8} y={69}>0.00</text>
                  <text x={plotW + 8} y={112}>-2.0σ</text>
                </g>
              </svg>
            </div>
          </div>
        </section>

        {/* Right Sidebar */}
        <aside
          aria-label="Check 3 Model Diagnostics"
          className="lg:col-span-4 xl:col-span-3 bg-dark-surface-container flex flex-col divide-y divide-border-subtle"
        >
          <div className="p-md">
            <article className="bg-dark-surface border border-border-subtle rounded-md p-md">
              <header className="flex items-center justify-between mb-xs">
                <h2 className="font-label text-label-sm text-text-muted">Check 3 Hypothesis</h2>
                <span className="font-label text-label-sm px-xs py-xs rounded-sm bg-positive-container text-positive">
                  PASS
                </span>
              </header>
              <p className="font-headline text-headline-md text-text-primary mb-xs">
                OOS Timing Alpha Confirmed
              </p>
              <p className="font-body text-body-sm text-text-muted">
                Lagged VIX, DXY, and Nasdaq-100 exogenous predictors improve out-of-sample Sharpe by
                +0.18 (Diebold-Mariano p = 0.024) by trimming BTC during liquidity tightening.
              </p>
            </article>
          </div>

          <div className="p-md">
            <div className="flex items-center justify-between mb-sm">
              <h2 className="font-label text-label-md text-text-primary">ARIMAX(1,1,1) Coefficients</h2>
              <span className="font-label text-label-sm text-text-muted">MLE Fit</span>
            </div>
            <div className="border border-border-subtle rounded-sm overflow-hidden bg-dark-surface">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border-subtle bg-dark-surface-container">
                    <th scope="col" className="px-sm py-xs text-text-muted font-label text-label-sm">Term</th>
                    <th scope="col" className="px-sm py-xs text-right text-text-muted font-label text-label-sm">Coef</th>
                    <th scope="col" className="px-sm py-xs text-right text-text-muted font-label text-label-sm">t-Stat</th>
                    <th scope="col" className="px-sm py-xs text-right text-text-muted font-label text-label-sm">p-Val</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle tabular-nums">
                  {CHECK3_COEFFICIENTS.map((row) => (
                    <tr
                      key={row.term}
                      className="hover:bg-dark-surface-elevated transition-colors duration-state-change"
                    >
                      <td className="px-sm py-xs font-mono text-mono-sm text-text-primary">{row.term}</td>
                      <td className="px-sm py-xs text-right font-body text-body-sm">
                        <span className={row.coefClass}>{row.coef}</span>
                      </td>
                      <td className="px-sm py-xs text-right font-body text-body-sm text-text-primary">
                        {row.tStat}
                      </td>
                      <td className="px-sm py-xs text-right font-body text-body-sm text-text-muted">
                        {row.pVal}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="p-md flex-1">
            <div className="flex items-center justify-between mb-sm">
              <h2 className="font-label text-label-md text-text-primary">Model Fit &amp; Validation</h2>
              <span className="font-label text-label-sm text-text-muted">Diagnostics</span>
            </div>
            <div className="space-y-sm tabular-nums">
              {CHECK3_DIAGNOSTICS.map((d) => (
                <div
                  key={d.label}
                  className="bg-dark-surface border border-border-subtle rounded-sm p-sm flex items-center justify-between"
                >
                  <span className="font-body text-body-sm text-text-muted">{d.label}</span>
                  <span className={`font-mono text-mono-sm ${d.valueClass}`}>{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </main>

      {/* Bottom Strip: OOS Strategy Comparison */}
      <section aria-label="Out-of-Sample Strategy Comparison" className="bg-dark-surface-container px-md py-md">
        <div className="flex flex-wrap items-center justify-between gap-sm mb-sm">
          <h2 className="font-title text-title-sm text-text-primary">
            Out-of-Sample Timing Comparison (Test: {testCompact})
          </h2>
          <span className="font-label text-label-sm text-text-muted">
            Dynamic Sleeve Sizing: 1%–6% BTC
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-md items-stretch">
          {MODEL_KEYS.map((key) => {
            const spec = CHECK3_MODELS[key];
            const isSelected = model === key;
            return (
              <article
                key={key}
                onClick={() => setModel(key)}
                className={`bg-dark-surface border rounded-md p-md cursor-pointer transition-colors duration-state-change ${
                  isSelected ? 'border-primary' : 'border-border-subtle hover:border-border-strong'
                }`}
              >
                <header className="flex items-center justify-between mb-sm">
                  <h3 className="font-label text-label-md text-text-primary">{spec.name}</h3>
                  {spec.badge ? (
                    <span className="font-label text-label-sm px-xs py-xs rounded-sm bg-positive-container text-positive">
                      {spec.badge}
                    </span>
                  ) : (
                    <span className="font-label text-label-sm text-text-muted">{spec.subtitle}</span>
                  )}
                </header>
                <div className="grid grid-cols-3 gap-sm pt-sm border-t border-border-subtle tabular-nums">
                  <div>
                    <div className="font-label text-label-sm text-text-muted">OOS Sharpe</div>
                    <div
                      className={`font-body text-body-md ${
                        key === 'arimax' ? 'text-positive' : 'text-text-primary'
                      }`}
                    >
                      {spec.sharpe}
                    </div>
                  </div>
                  <div>
                    <div className="font-label text-label-sm text-text-muted">Max DD</div>
                    <div className="font-body text-body-md text-negative">{spec.maxDd}</div>
                  </div>
                  <div>
                    <div className="font-label text-label-sm text-text-muted">Hit Rate</div>
                    <div className="font-body text-body-md text-text-primary">{spec.hitRate}</div>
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
