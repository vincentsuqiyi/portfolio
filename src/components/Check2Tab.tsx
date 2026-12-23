import { useRef, useState } from 'react';
import {
  CHECK2_DOWNSIDE_CAPTURE,
  CHECK2_EVENT_STUDY,
  CHECK2_LANDMARK_CRISES,
  CHECK2_SPREADS,
  CHECK2_STRESS_MODES,
  StressMode,
} from '../data/terminalData';
import { useElementWidth } from '../hooks/useElementWidth';
import { CheckExplainer } from './CheckExplainer';

const STRESS_TABS: { id: StressMode; label: string }[] = [
  { id: 'crises', label: 'All 21 Crises' },
  { id: 'spx2', label: 'SPX ≤ -2% Days (68)' },
  { id: 'vix30', label: 'VIX > 30 Regimes' },
];

interface Check2TabProps {
  checkPass: boolean;
}

export function Check2Tab({ checkPass }: Check2TabProps) {
  const [stressMode, setStressMode] = useState<StressMode>('crises');
  const [showAssets, setShowAssets] = useState({ btc: true, gld: true, spx: true });
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);
  const [eventHoverIdx, setEventHoverIdx] = useState<number | null>(null);

  const chartWrapRef = useRef<HTMLDivElement>(null);
  const svgWidth = useElementWidth(chartWrapRef, 860);
  const padL = 44;
  const padR = 16;
  const plotW = Math.max(200, svgWidth - padL - padR);
  const barH = 264;
  const zeroY = 60;
  const pxPerPct = 3.1;
  const slotW = plotW / CHECK2_LANDMARK_CRISES.length;
  const barW = Math.max(10, Math.min(20, (slotW - 22) / 3));

  const modeInfo = CHECK2_STRESS_MODES[stressMode];
  const eventPlotW = Math.max(200, svgWidth - 54);
  const eventH = 128;

  const yEvent = (val: number) => 30 + (Math.abs(Math.min(0, val)) / 20) * 85 - (Math.max(0, val) / 20) * 85;
  const xEvent = (idx: number) => (CHECK2_EVENT_STUDY[idx].x / 845) * eventPlotW;

  const buildEventPath = (key: 'btc' | 'gld' | 'spx') =>
    CHECK2_EVENT_STUDY.map(
      (pt, i) => `${i === 0 ? 'M' : 'L'}${xEvent(i).toFixed(1)},${yEvent(pt[key]).toFixed(1)}`
    ).join(' ');

  const activeEvent =
    eventHoverIdx !== null
      ? CHECK2_EVENT_STUDY[eventHoverIdx]
      : CHECK2_EVENT_STUDY[CHECK2_EVENT_STUDY.length - 1];

  const handleEventHover = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = Math.max(0, Math.min(eventPlotW, e.clientX - rect.left));
    const normX = (relX / eventPlotW) * 845;
    let best = 0;
    let bestDist = Infinity;
    CHECK2_EVENT_STUDY.forEach((pt, idx) => {
      const dist = Math.abs(pt.x - normX);
      if (dist < bestDist) {
        bestDist = dist;
        best = idx;
      }
    });
    setEventHoverIdx(best);
  };

  return (
    <>
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 border-b border-border-subtle">
        {/* Main Chart Area */}
        <section
          aria-label="Crash Days Stress Test Charts"
          className="lg:col-span-8 xl:col-span-9 flex flex-col lg:border-r border-border-subtle bg-dark-surface min-w-0"
        >
          {/* Toolbar */}
          <div className="px-md py-sm bg-dark-surface-container border-b border-border-subtle flex flex-wrap items-center justify-between gap-sm">
            <div className="flex items-center gap-md flex-wrap">
              <div className="flex items-center gap-xs">
                <h1 className="font-title text-title-sm text-text-primary">
                  Check 2: Crash Days — Tail-Risk &amp; Crisis Stress Test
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
                aria-label="Stress Filter"
              >
                {STRESS_TABS.map((tab) => {
                  const active = stressMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setStressMode(tab.id)}
                      className={`px-sm py-xs rounded-sm font-label text-label-sm transition-colors duration-state-change cursor-pointer whitespace-nowrap border ${
                        active
                          ? 'bg-dark-surface-elevated text-text-primary border-border-strong'
                          : 'text-text-muted hover:text-text-primary border-transparent'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-xs" role="group" aria-label="Asset Series">
              {[
                { key: 'btc' as const, label: 'Bitcoin', color: 'bg-btc-orange' },
                { key: 'gld' as const, label: 'Gold', color: 'bg-gold-blue' },
                { key: 'spx' as const, label: 'S&P 500', color: 'bg-sp500-teal' },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={showAssets[item.key]}
                  onClick={() => setShowAssets((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                  className={`inline-flex items-center gap-xs px-sm py-xs rounded-sm bg-dark-surface border border-border-subtle text-text-primary cursor-pointer transition-opacity whitespace-nowrap ${
                    showAssets[item.key] ? 'opacity-100' : 'opacity-40'
                  }`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full ${item.color}`} aria-hidden="true" />
                  <span className="font-label text-label-sm">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          <CheckExplainer
            checkId="check2"
            verdictOverride={{
              passed: checkPass,
              verdictLabel: checkPass ? 'PASS (UNDER TOLERANCE)' : 'FAIL',
            }}
          />

          {/* Top Chart: Grouped Bar Chart */}
          <div className="relative flex-1 min-h-72 border-b border-border-subtle bg-dark-surface p-md flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-sm mb-sm">
              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-text-primary">
                  Crisis Window Return Comparison (8 Landmark Equity Drawdowns, 2018–2026)
                </span>
                <div className="flex flex-wrap items-center gap-md tabular-nums font-body text-body-sm text-text-muted">
                  <span>
                    {modeInfo.label}:{' '}
                    <span className="text-btc-orange">BTC {modeInfo.btcMean}</span> |{' '}
                    <span className="text-text-primary">GLD {modeInfo.gldMean}</span> |{' '}
                    <span className="text-sp500-teal">SPX {modeInfo.spxMean}</span>
                  </span>
                </div>
              </div>
              <span className="font-label text-label-sm text-text-muted tabular-nums">Zero Line = 0.0%</span>
            </div>

            <div ref={chartWrapRef} className="relative flex-1 w-full min-h-60 select-none">
              <svg width={svgWidth} height={barH} className="block overflow-visible">
                <g stroke="#2A2E39" strokeWidth="1">
                  <line x1={padL} y1={25} x2={padL + plotW} y2={25} />
                  <line x1={padL} y1={zeroY} x2={padL + plotW} y2={zeroY} stroke="#8A8D98" strokeDasharray="4 4" />
                  <line x1={padL} y1={125} x2={padL + plotW} y2={125} />
                  <line x1={padL} y1={190} x2={padL + plotW} y2={190} />
                  <line x1={padL} y1={245} x2={padL + plotW} y2={245} />
                </g>

                <g fill="#8A8D98" fontFamily="Inter, sans-serif" fontSize="11" textAnchor="end">
                  <text x={padL - 8} y={29}>+10%</text>
                  <text x={padL - 8} y={64}>0%</text>
                  <text x={padL - 8} y={129}>-20%</text>
                  <text x={padL - 8} y={194}>-40%</text>
                  <text x={padL - 8} y={249}>-60%</text>
                </g>

                {CHECK2_LANDMARK_CRISES.map((c, i) => {
                  const groupW = barW * 3 + 8;
                  const baseX = padL + i * slotW + (slotW - groupW) / 2;
                  const bars = [
                    { key: 'btc' as const, val: c.btc * modeInfo.scale, color: '#F47230', dx: 0 },
                    { key: 'gld' as const, val: c.gld * modeInfo.scale, color: '#257DE0', dx: barW + 4 },
                    { key: 'spx' as const, val: c.spx * modeInfo.scale, color: '#00B894', dx: (barW + 4) * 2 },
                  ];
                  const isHovered = hoveredBarIdx === i;

                  return (
                    <g
                      key={c.label}
                      onMouseEnter={() => setHoveredBarIdx(i)}
                      onMouseLeave={() => setHoveredBarIdx(null)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={padL + i * slotW + 2}
                        y={16}
                        width={slotW - 4}
                        height={232}
                        fill={isHovered ? '#252A36' : 'transparent'}
                        opacity={isHovered ? 0.55 : 0}
                        rx="3"
                      />
                      {bars.map(
                        (b) =>
                          showAssets[b.key] && (
                            <rect
                              key={b.key}
                              x={baseX + b.dx}
                              y={b.val >= 0 ? zeroY - Math.abs(b.val) * pxPerPct : zeroY}
                              width={barW}
                              height={Math.max(2, Math.abs(b.val) * pxPerPct)}
                              rx="2"
                              fill={b.color}
                            />
                          )
                      )}
                      <text
                        x={padL + i * slotW + slotW / 2}
                        y={260}
                        fill={isHovered ? '#D1D4DC' : '#8A8D98'}
                        fontFamily="Inter, sans-serif"
                        fontSize="11"
                        textAnchor="middle"
                      >
                        {c.label}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {hoveredBarIdx !== null && (() => {
                const c = CHECK2_LANDMARK_CRISES[hoveredBarIdx];
                const xPos = padL + hoveredBarIdx * slotW + slotW / 2;
                return (
                  <div
                    className="pointer-events-none absolute top-2 bg-dark-surface-container border border-border-strong rounded-sm px-sm py-xs tabular-nums z-20 min-w-36"
                    style={{ left: xPos > svgWidth * 0.7 ? xPos - 150 : xPos + 12 }}
                  >
                    <div className="font-label text-label-sm font-semibold text-text-primary mb-xs">{c.label}</div>
                    <div className="flex justify-between gap-md font-mono text-mono-sm">
                      <span className="text-btc-orange">BTC</span>
                      <span className="text-negative">{(c.btc * modeInfo.scale).toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between gap-md font-mono text-mono-sm">
                      <span className="text-gold-blue">GLD</span>
                      <span className={c.gld >= 0 ? 'text-positive' : 'text-negative'}>
                        {c.gld >= 0 ? '+' : ''}
                        {(c.gld * modeInfo.scale).toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex justify-between gap-md font-mono text-mono-sm">
                      <span className="text-sp500-teal">SPX</span>
                      <span className="text-negative">{(c.spx * modeInfo.scale).toFixed(1)}%</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Bottom Chart: Event-Study Path */}
          <div className="bg-dark-surface p-md flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-sm mb-xs">
              <div className="flex flex-wrap items-center gap-md">
                <span className="font-label text-label-md text-text-primary">
                  Event-Study Path Around SPX Crash Days (T-5 to T+20 Trading Days)
                </span>
                <div className="flex items-center gap-md tabular-nums font-body text-body-sm">
                  <span className="text-btc-orange">
                    BTC {activeEvent.day}: {activeEvent.btc > 0 ? '+' : ''}
                    {activeEvent.btc.toFixed(1)}%
                  </span>
                  <span className="text-text-primary">
                    GLD {activeEvent.day}: {activeEvent.gld >= 0 ? '+' : ''}
                    {activeEvent.gld.toFixed(1)}%
                  </span>
                  <span className="text-sp500-teal">
                    SPX {activeEvent.day}: {activeEvent.spx > 0 ? '+' : ''}
                    {activeEvent.spx.toFixed(1)}%
                  </span>
                </div>
              </div>
              <span className="font-label text-label-sm text-text-muted">T=0 Crash Shock</span>
            </div>

            <div className="w-full select-none">
              <svg
                width={svgWidth}
                height={eventH}
                className="block overflow-visible cursor-crosshair"
                onMouseMove={handleEventHover}
                onMouseLeave={() => setEventHoverIdx(null)}
              >
                <line x1={0} y1={30} x2={eventPlotW} y2={30} stroke="#8A8D98" strokeWidth="1" strokeDasharray="4 4" />
                <line x1={0} y1={72.5} x2={eventPlotW} y2={72.5} stroke="#2A2E39" strokeWidth="1" />
                <line x1={0} y1={115} x2={eventPlotW} y2={115} stroke="#2A2E39" strokeWidth="1" />
                <line
                  x1={(170 / 845) * eventPlotW}
                  y1={10}
                  x2={(170 / 845) * eventPlotW}
                  y2={120}
                  stroke="#F34D5A"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />

                {showAssets.gld && (
                  <path d={buildEventPath('gld')} fill="none" stroke="#257DE0" strokeWidth="2" strokeLinejoin="round" />
                )}
                {showAssets.spx && (
                  <path d={buildEventPath('spx')} fill="none" stroke="#00B894" strokeWidth="2" strokeLinejoin="round" />
                )}
                {showAssets.btc && (
                  <path d={buildEventPath('btc')} fill="none" stroke="#F47230" strokeWidth="2.2" strokeLinejoin="round" />
                )}

                <g fill="#8A8D98" fontFamily="Inter, sans-serif" fontSize="11" textAnchor="start">
                  <text x={eventPlotW + 8} y={34}>0%</text>
                  <text x={eventPlotW + 8} y={76}>-10%</text>
                  <text x={eventPlotW + 8} y={119}>-20%</text>
                </g>

                {eventHoverIdx !== null && (
                  <g>
                    <line
                      x1={xEvent(eventHoverIdx)}
                      y1={10}
                      x2={xEvent(eventHoverIdx)}
                      y2={118}
                      stroke="#8A8D98"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                    {showAssets.btc && (
                      <circle cx={xEvent(eventHoverIdx)} cy={yEvent(activeEvent.btc)} r="3.5" fill="#F47230" stroke="#131722" strokeWidth="1.5" />
                    )}
                    {showAssets.gld && (
                      <circle cx={xEvent(eventHoverIdx)} cy={yEvent(activeEvent.gld)} r="3.5" fill="#257DE0" stroke="#131722" strokeWidth="1.5" />
                    )}
                    {showAssets.spx && (
                      <circle cx={xEvent(eventHoverIdx)} cy={yEvent(activeEvent.spx)} r="3.5" fill="#00B894" stroke="#131722" strokeWidth="1.5" />
                    )}
                  </g>
                )}
              </svg>
            </div>
          </div>
        </section>

        {/* Right Sidebar */}
        <aside
          aria-label="Check 2 Tail-Risk Breakdown"
          className="lg:col-span-4 xl:col-span-3 bg-dark-surface-container flex flex-col divide-y divide-border-subtle"
        >
          <div className="p-md">
            <article className="bg-dark-surface border border-border-subtle rounded-md p-md">
              <header className="flex items-center justify-between mb-xs">
                <h2 className="font-label text-label-sm text-text-muted">Check 2 Hypothesis</h2>
                <span className="font-label text-label-sm px-xs py-xs rounded-sm bg-negative-container text-negative">
                  FAIL
                </span>
              </header>
              <p className="font-headline text-headline-md text-text-primary mb-xs">
                High-Beta Liquidity Proxy
              </p>
              <p className="font-body text-body-sm text-text-muted">
                Across 21 equity stress regimes, Gold gained +2.1% on average while Bitcoin fell -18.4%
                with 164% downside capture, failing the crisis hedge test.
              </p>
            </article>
          </div>

          <div className="p-md">
            <div className="flex items-center justify-between mb-sm">
              <h2 className="font-label text-label-md text-text-primary">Downside Capture (21 Crises)</h2>
              <span className="font-label text-label-sm text-text-muted">vs. SPX</span>
            </div>
            <div className="border border-border-subtle rounded-sm overflow-hidden bg-dark-surface">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border-subtle bg-dark-surface-container">
                    <th scope="col" className="px-sm py-xs text-text-muted font-label text-label-sm">Asset</th>
                    <th scope="col" className="px-sm py-xs text-right text-text-muted font-label text-label-sm">Avg</th>
                    <th scope="col" className="px-sm py-xs text-right text-text-muted font-label text-label-sm">Worst</th>
                    <th scope="col" className="px-sm py-xs text-right text-text-muted font-label text-label-sm">Cap %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle tabular-nums">
                  {CHECK2_DOWNSIDE_CAPTURE.map((row) => (
                    <tr
                      key={row.asset}
                      className="hover:bg-dark-surface-elevated transition-colors duration-state-change"
                    >
                      <td className="px-sm py-xs font-mono text-mono-sm">
                        <span className={row.assetClass}>{row.asset}</span>
                      </td>
                      <td className="px-sm py-xs text-right font-body text-body-sm">
                        <span className={row.avgClass}>{row.avg}</span>
                      </td>
                      <td className="px-sm py-xs text-right font-body text-body-sm text-negative">
                        {row.worst}
                      </td>
                      <td className="px-sm py-xs text-right font-body text-body-sm">
                        <span className={row.capClass}>{row.cap}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="p-md flex-1">
            <div className="flex items-center justify-between mb-sm">
              <h2 className="font-label text-label-md text-text-primary">Landmark Crisis Spreads</h2>
              <span className="font-label text-label-sm text-text-muted">BTC vs. GLD</span>
            </div>
            <div className="space-y-sm tabular-nums">
              {CHECK2_SPREADS.map((item) => (
                <div
                  key={item.name}
                  className="bg-dark-surface border border-border-subtle rounded-sm p-sm flex items-center justify-between"
                >
                  <div>
                    <div className="font-body text-body-sm text-text-primary">{item.name}</div>
                    <div className="font-label text-label-sm text-text-muted">{item.detail}</div>
                  </div>
                  <span className="font-mono text-mono-sm text-negative whitespace-nowrap">
                    {item.spread}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </main>

      {/* Bottom Tail-Risk Cards */}
      <section aria-label="Crisis Tail-Risk Summary" className="bg-dark-surface-container px-md py-md">
        <div className="flex flex-wrap items-center justify-between gap-sm mb-sm">
          <h2 className="font-title text-title-sm text-text-primary">
            Tail-Risk Metrics Across 21 Crisis Windows (2018–2026)
          </h2>
          <span className="font-label text-label-sm text-text-muted">
            Gold Preserved Capital in 17 of 21 Crises; Bitcoin in 3 of 21
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-md items-stretch">
          <article className="bg-dark-surface border border-border-subtle rounded-md p-md">
            <header className="flex items-center justify-between mb-sm">
              <h3 className="font-label text-label-md text-btc-orange">Bitcoin (BTC-USD)</h3>
              <span className="font-label text-label-sm px-xs py-xs rounded-sm bg-negative-container text-negative">
                3 / 21 POSITIVE
              </span>
            </header>
            <div className="grid grid-cols-3 gap-sm pt-sm border-t border-border-subtle tabular-nums">
              <div>
                <div className="font-label text-label-sm text-text-muted">Avg Crisis</div>
                <div className="font-body text-body-md text-negative">-18.4%</div>
              </div>
              <div>
                <div className="font-label text-label-sm text-text-muted">Worst Window</div>
                <div className="font-body text-body-md text-negative">-53.2%</div>
              </div>
              <div>
                <div className="font-label text-label-sm text-text-muted">Downside β</div>
                <div className="font-body text-body-md text-text-primary">1.64</div>
              </div>
            </div>
          </article>

          <article className="bg-dark-surface border border-border-subtle rounded-md p-md">
            <header className="flex items-center justify-between mb-sm">
              <h3 className="font-label text-label-md text-text-primary">Gold (GLD)</h3>
              <span className="font-label text-label-sm px-xs py-xs rounded-sm bg-positive-container text-positive">
                17 / 21 POSITIVE
              </span>
            </header>
            <div className="grid grid-cols-3 gap-sm pt-sm border-t border-border-subtle tabular-nums">
              <div>
                <div className="font-label text-label-sm text-text-muted">Avg Crisis</div>
                <div className="font-body text-body-md text-positive">+2.1%</div>
              </div>
              <div>
                <div className="font-label text-label-sm text-text-muted">Worst Window</div>
                <div className="font-body text-body-md text-negative">-3.6%</div>
              </div>
              <div>
                <div className="font-label text-label-sm text-text-muted">Downside β</div>
                <div className="font-body text-body-md text-positive">-0.12</div>
              </div>
            </div>
          </article>

          <article className="bg-dark-surface border border-border-subtle rounded-md p-md">
            <header className="flex items-center justify-between mb-sm">
              <h3 className="font-label text-label-md text-sp500-teal">S&amp;P 500 (^SP500TR)</h3>
              <span className="font-label text-label-sm text-text-muted">BENCHMARK</span>
            </header>
            <div className="grid grid-cols-3 gap-sm pt-sm border-t border-border-subtle tabular-nums">
              <div>
                <div className="font-label text-label-sm text-text-muted">Avg Crisis</div>
                <div className="font-body text-body-md text-negative">-11.2%</div>
              </div>
              <div>
                <div className="font-label text-label-sm text-text-muted">Worst Window</div>
                <div className="font-body text-body-md text-negative">-33.8%</div>
              </div>
              <div>
                <div className="font-label text-label-sm text-text-muted">Downside β</div>
                <div className="font-body text-body-md text-text-primary">1.00</div>
              </div>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
