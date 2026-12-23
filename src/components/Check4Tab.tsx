import { useRef, useState } from 'react';
import {
  CHECK4_DELTA_DD_NUM,
  CHECK4_WEIGHT_LIST,
  CHECK4_WEIGHTS,
  SleeveWeight,
} from '../data/terminalData';
import { useElementWidth } from '../hooks/useElementWidth';
import { CheckExplainer } from './CheckExplainer';

interface Check4TabProps {
  maxDdTolerancePp: number;
}

const FRONTIER_NODES: { key: SleeveWeight | '10'; x: number; y: number; ddNum: number; label: string }[] = [
  { key: '0', x: 90, y: 205, ddNum: 0.0, label: '0%' },
  { key: '2', x: 245, y: 140, ddNum: 0.36, label: '2%' },
  { key: '4', x: 385, y: 108, ddNum: 0.74, label: '4% HOLD (+0.74 pp)' },
  { key: '6', x: 535, y: 84, ddNum: 1.18, label: '6% BUY (+1.18 pp)' },
  { key: '8', x: 685, y: 70, ddNum: 1.64, label: '8%' },
  { key: '10', x: 820, y: 62, ddNum: 1.95, label: '10%' },
];

export function Check4Tab({ maxDdTolerancePp }: Check4TabProps) {
  const [weight, setWeight] = useState<SleeveWeight>('4');

  const chartWrapRef = useRef<HTMLDivElement>(null);
  const svgWidth = useElementWidth(chartWrapRef, 860);
  const plotW = Math.max(200, svgWidth - 40);
  const frontierH = 264;
  const ddPlotW = Math.max(200, svgWidth - 54);
  const ddH = 128;

  const active = CHECK4_WEIGHTS[weight];
  const tolStr = maxDdTolerancePp.toFixed(2);
  const activeDeltaDd = CHECK4_DELTA_DD_NUM[weight];
  const activeBreach = activeDeltaDd > maxDdTolerancePp + 1e-9;
  const holdBreach = CHECK4_DELTA_DD_NUM['4'] > maxDdTolerancePp + 1e-9;
  const buyBreach = CHECK4_DELTA_DD_NUM['6'] > maxDdTolerancePp + 1e-9;
  let maxAllowedPct = 0;
  for (const w of ['2', '4', '6', '8'] as SleeveWeight[]) {
    if (CHECK4_DELTA_DD_NUM[w] <= maxDdTolerancePp + 1e-9) {
      maxAllowedPct = Number(w);
    }
  }
  const xScale = (x: number) => (x / 900) * svgWidth;
  // Linear mapping matching axis ticks: 0.00 pp -> x=90, +1.00 pp -> x=475, +2.00 pp -> x=840
  const limitRawX = Math.max(90, Math.min(860, 90 + maxDdTolerancePp * 385));
  const limitX = xScale(limitRawX);

  const scaleDdPath = (rawPath: string) =>
    rawPath.replace(/([ML])(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)/g, (_m, cmd, x, y) => {
      const nx = ((parseFloat(x) / 845) * ddPlotW).toFixed(1);
      return `${cmd}${nx},${y}`;
    });

  const baselineDdPath = scaleDdPath(CHECK4_WEIGHTS['0'].ddPath);
  const activeDdPath = scaleDdPath(active.ddPath);

  return (
    <>
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 border-b border-border-subtle">
        {/* Main Chart Area */}
        <section
          aria-label="Portfolio Frontier and Drawdown Charts"
          className="lg:col-span-8 xl:col-span-9 flex flex-col lg:border-r border-border-subtle bg-dark-surface min-w-0"
        >
          {/* Toolbar */}
          <div className="px-md py-sm bg-dark-surface-container border-b border-border-subtle flex flex-wrap items-center justify-between gap-sm">
            <div className="flex items-center gap-md flex-wrap">
              <div className="flex items-center gap-xs">
                <h1 className="font-title text-title-sm text-text-primary">
                  Check 4: Portfolio — Drawdown Limit &amp; Allocation Frontier
                </h1>
                <span
                  className={`font-label text-label-sm px-xs py-xs rounded-sm whitespace-nowrap ${
                    activeBreach
                      ? 'bg-negative-container text-negative'
                      : 'bg-positive-container text-positive'
                  }`}
                >
                  {activeBreach ? 'BREACH' : 'WITHIN LIMIT'}
                </span>
              </div>

              <div
                className="inline-flex items-center bg-dark-surface rounded-sm border border-border-subtle p-xs gap-xs tabular-nums"
                role="group"
                aria-label="BTC Sleeve Weight"
              >
                {CHECK4_WEIGHT_LIST.map((w) => {
                  const isActive = weight === w;
                  return (
                    <button
                      key={w}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setWeight(w)}
                      className={`px-sm py-xs rounded-sm font-label text-label-sm transition-colors duration-state-change cursor-pointer whitespace-nowrap border ${
                        isActive
                          ? 'bg-dark-surface-elevated text-text-primary border-border-strong'
                          : 'text-text-muted hover:text-text-primary border-transparent'
                      }`}
                    >
                      {CHECK4_WEIGHTS[w].btnLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="inline-flex items-center gap-xs px-sm py-xs rounded-sm bg-dark-surface border border-border-subtle tabular-nums whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-negative" aria-hidden="true" />
              <span className="font-label text-label-sm text-text-muted">Policy Limit: ΔDD ≤ {tolStr} pp</span>
            </div>
          </div>

          <CheckExplainer
            checkId="check4"
            verdictOverride={{
              passed: !holdBreach,
              verdictLabel: holdBreach
                ? `BREACH (HOLD > ${tolStr} pp)`
                : buyBreach
                  ? `PASS (HOLD ≤ ${tolStr} pp)`
                  : `PASS (BUY ≤ ${tolStr} pp)`,
            }}
          />

          {/* Top Chart: Allocation Frontier */}
          <div className="relative flex-1 min-h-72 border-b border-border-subtle bg-dark-surface p-md flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-sm mb-sm">
              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-text-primary">
                  Endowment Allocation Frontier (Annualized Return vs. Incremental Max Drawdown)
                </span>
                <div className="flex flex-wrap items-center gap-md tabular-nums font-body text-body-sm text-text-muted">
                  <span>
                    Selected {active.label}:{' '}
                    <span className={activeBreach ? 'text-negative' : active.rule === 'BASE' ? 'text-text-primary' : 'text-positive'}>
                      Ann. Return +{active.annReturn} | ΔMax DD {active.deltaDd} (
                      {activeBreach ? 'POLICY BREACH' : active.rule === 'BASE' ? 'BASELINE' : 'WITHIN LIMIT'})
                    </span>
                  </span>
                </div>
              </div>
              <span className="font-label text-label-sm text-negative tabular-nums">
                Red Zone: ΔDD &gt; {tolStr} pp
              </span>
            </div>

            <div ref={chartWrapRef} className="relative flex-1 w-full min-h-60 select-none">
              <svg width={svgWidth} height={frontierH} className="block overflow-visible">
                <g stroke="#2A2E39" strokeWidth="1">
                  {[30, 80, 130, 180, 230].map((y) => (
                    <line key={y} x1={xScale(50)} y1={y} x2={xScale(860)} y2={y} />
                  ))}
                </g>

                {/* Policy Breach Zone */}
                <rect
                  x={limitX}
                  y={20}
                  width={Math.max(20, xScale(860) - limitX)}
                  height={215}
                  fill="#F34D5A"
                  opacity="0.08"
                />
                <line
                  x1={limitX}
                  y1={20}
                  x2={limitX}
                  y2={235}
                  stroke="#F34D5A"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                <text
                  x={limitRawX > 720 ? limitX - 8 : limitX + 8}
                  y={38}
                  fill="#F34D5A"
                  fontFamily="Inter, sans-serif"
                  fontSize="11"
                  textAnchor={limitRawX > 720 ? 'end' : 'start'}
                >
                  {tolStr} pp Policy Limit
                </text>

                {/* Frontier Curve */}
                <path
                  d={`M${xScale(90)},205 Q${xScale(260)},130 ${xScale(410)},104 T${xScale(660)},74 T${xScale(820)},62`}
                  fill="none"
                  stroke="#2962FF"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />

                {/* Weight Nodes */}
                {FRONTIER_NODES.map((n) => {
                  const isSelected = n.key === weight;
                  const nodeBreach = n.ddNum > maxDdTolerancePp + 1e-9;
                  const fill = nodeBreach ? '#F34D5A' : n.key === '0' ? '#8A8D98' : '#18A089';
                  const isClickable = n.key !== '10';
                  return (
                    <g
                      key={n.key}
                      onClick={() => isClickable && setWeight(n.key as SleeveWeight)}
                      className={isClickable ? 'cursor-pointer' : ''}
                    >
                      <circle
                        cx={xScale(n.x)}
                        cy={n.y}
                        r={isSelected ? 7 : 5}
                        fill={fill}
                        stroke={isSelected ? '#D1D4DC' : '#131722'}
                        strokeWidth={isSelected ? 2 : 1.5}
                      />
                      <text
                        x={xScale(n.x)}
                        y={n.key === '0' || n.key === '2' ? n.y + 18 : n.y - 14}
                        fill={
                          isSelected
                            ? nodeBreach
                              ? '#F34D5A'
                              : '#18A089'
                            : nodeBreach && (n.key === '6' || n.key === '4')
                              ? '#F34D5A'
                              : '#8A8D98'
                        }
                        fontFamily="Inter, sans-serif"
                        fontSize="11"
                        textAnchor="middle"
                      >
                        {n.label}
                      </text>
                    </g>
                  );
                })}

                <g fill="#8A8D98" fontFamily="Inter, sans-serif" fontSize="11" textAnchor="end">
                  <text x={xScale(42)} y={34}>12.0%</text>
                  <text x={xScale(42)} y={84}>11.0%</text>
                  <text x={xScale(42)} y={134}>10.0%</text>
                  <text x={xScale(42)} y={184}>9.0%</text>
                  <text x={xScale(42)} y={234}>8.0%</text>
                </g>

                <g fill="#8A8D98" fontFamily="Inter, sans-serif" fontSize="11" textAnchor="middle">
                  {[
                    [90, '0.00 pp'],
                    [282, '+0.50 pp'],
                    [475, '+1.00 pp'],
                    [667, '+1.50 pp'],
                    [840, '+2.00 pp'],
                  ].map(([x, lbl]) => (
                    <text key={lbl as string} x={xScale(x as number)} y={256}>
                      {lbl}
                    </text>
                  ))}
                </g>
              </svg>
              {/* keep unused plotW warning out by using it implicitly if needed */}
              <span className="sr-only">{plotW}</span>
            </div>
          </div>

          {/* Bottom Chart: Underwater Drawdown Curve */}
          <div className="bg-dark-surface p-md flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-sm mb-xs">
              <div className="flex flex-wrap items-center gap-md">
                <span className="font-label text-label-md text-text-primary">
                  Endowment Underwater Drawdown Curve (2018–2026)
                </span>
                <div className="flex items-center gap-md tabular-nums">
                  <span className="inline-flex items-center gap-xs">
                    <span className="w-2.5 h-0.5 bg-text-muted inline-block" aria-hidden="true" />
                    <span className="font-body text-body-sm text-text-muted">0% Baseline: -14.20%</span>
                  </span>
                  <span className="inline-flex items-center gap-xs">
                    <span className="w-2.5 h-0.5 bg-btc-orange inline-block" aria-hidden="true" />
                    <span className="font-body text-body-sm text-btc-orange">
                      {active.btnLabel}: {active.maxDd}
                    </span>
                  </span>
                </div>
              </div>
              <span className="font-label text-label-sm text-text-muted">0% High-Water Mark</span>
            </div>

            <div className="w-full select-none">
              <svg width={svgWidth} height={ddH} className="block overflow-visible">
                <line x1={0} y1={20} x2={ddPlotW} y2={20} stroke="#8A8D98" strokeWidth="1" strokeDasharray="4 4" />
                <line x1={0} y1={65} x2={ddPlotW} y2={65} stroke="#2A2E39" strokeWidth="1" />
                <line x1={0} y1={110} x2={ddPlotW} y2={110} stroke="#2A2E39" strokeWidth="1" />

                <path d={baselineDdPath} fill="none" stroke="#8A8D98" strokeWidth="1.6" strokeLinejoin="round" />
                <path d={activeDdPath} fill="none" stroke="#F47230" strokeWidth="2" strokeLinejoin="round" />

                <g fill="#8A8D98" fontFamily="Inter, sans-serif" fontSize="11" textAnchor="start">
                  <text x={ddPlotW + 8} y={24}>0%</text>
                  <text x={ddPlotW + 8} y={69}>-8%</text>
                  <text x={ddPlotW + 8} y={114}>-16%</text>
                </g>
              </svg>
            </div>
          </div>
        </section>

        {/* Right Sidebar */}
        <aside
          aria-label="Check 4 Policy and Sensitivity"
          className="lg:col-span-4 xl:col-span-3 bg-dark-surface-container flex flex-col divide-y divide-border-subtle"
        >
          <div className="p-md">
            <article className="bg-dark-surface border border-border-subtle rounded-md p-md">
              <header className="flex items-center justify-between mb-xs">
                <h2 className="font-label text-label-sm text-text-muted">Check 4 Policy Limit</h2>
                <span
                  className={`font-label text-label-sm px-xs py-xs rounded-sm whitespace-nowrap ${
                    activeBreach
                      ? 'bg-negative-container text-negative'
                      : 'bg-positive-container text-positive'
                  }`}
                >
                  {activeBreach ? 'BREACH' : 'WITHIN LIMIT'}
                </span>
              </header>
              <p className="font-headline text-headline-md text-text-primary mb-xs tabular-nums">
                {maxAllowedPct}% BTC Max Allowed
              </p>
              <p className="font-body text-body-sm text-text-muted tabular-nums">
                Under a ≤ {tolStr} pp limit, 4% HOLD (+0.74 pp) is{' '}
                {holdBreach ? 'over limit' : 'within limit'} and 6% BUY (+1.18 pp) is{' '}
                {buyBreach ? 'over limit' : 'within limit'}.
              </p>
            </article>
          </div>

          <div className="p-md">
            <div className="flex items-center justify-between mb-sm">
              <h2 className="font-label text-label-md text-text-primary">BTC Weight Sensitivity</h2>
              <span className="font-label text-label-sm text-text-muted">2018–2026</span>
            </div>
            <div className="border border-border-subtle rounded-sm overflow-hidden bg-dark-surface">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border-subtle bg-dark-surface-container">
                    <th scope="col" className="px-sm py-xs text-text-muted font-label text-label-sm">BTC %</th>
                    <th scope="col" className="px-sm py-xs text-right text-text-muted font-label text-label-sm">Ret</th>
                    <th scope="col" className="px-sm py-xs text-right text-text-muted font-label text-label-sm">ΔDD</th>
                    <th scope="col" className="px-sm py-xs text-right text-text-muted font-label text-label-sm">Rule</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle tabular-nums">
                  {CHECK4_WEIGHT_LIST.map((w) => {
                    const row = CHECK4_WEIGHTS[w];
                    const selected = w === weight;
                    const rowBreach = CHECK4_DELTA_DD_NUM[w] > maxDdTolerancePp + 1e-9;
                    const rowRule = w === '0' ? 'BASE' : rowBreach ? 'BREACH' : w === '4' ? 'HOLD OK' : 'PASS';
                    return (
                      <tr
                        key={w}
                        onClick={() => setWeight(w)}
                        className={`cursor-pointer transition-colors duration-state-change ${
                          selected ? 'bg-dark-surface-elevated' : 'hover:bg-dark-surface-elevated/60'
                        }`}
                      >
                        <td className="px-sm py-xs font-mono text-mono-sm">
                          <span className={selected ? 'text-btc-orange' : 'text-text-primary'}>
                            {w}%
                          </span>
                        </td>
                        <td className="px-sm py-xs text-right font-body text-body-sm text-text-primary">
                          {row.annReturn}
                        </td>
                        <td className="px-sm py-xs text-right font-body text-body-sm">
                          <span
                            className={
                              rowBreach
                                ? 'text-negative'
                                : w === '0'
                                  ? 'text-text-muted'
                                  : 'text-positive'
                            }
                          >
                            {row.deltaDd.replace(' pp', '')}
                          </span>
                        </td>
                        <td className="px-sm py-xs text-right font-label text-label-sm">
                          <span
                            className={
                              rowBreach
                                ? 'text-negative'
                                : w === '0'
                                  ? 'text-text-muted'
                                  : 'text-positive'
                            }
                          >
                            {rowRule}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="p-md flex-1">
            <div className="flex items-center justify-between mb-sm">
              <h2 className="font-label text-label-md text-text-primary">
                Target Endowment Mix ({active.btnLabel})
              </h2>
              <span className="font-label text-label-sm text-text-muted tabular-nums">100%</span>
            </div>
            <div className="space-y-sm tabular-nums">
              <div className="bg-dark-surface border border-border-subtle rounded-sm p-sm flex items-center justify-between">
                <span className="font-body text-body-sm text-sp500-teal">US Equities (^SP500TR)</span>
                <span className="font-mono text-mono-sm text-text-primary">{active.mix.equities}</span>
              </div>
              <div className="bg-dark-surface border border-border-subtle rounded-sm p-sm flex items-center justify-between">
                <span className="font-body text-body-sm text-text-primary">US Aggregate Bonds (AGG)</span>
                <span className="font-mono text-mono-sm text-text-primary">{active.mix.bonds}</span>
              </div>
              <div className="bg-dark-surface border border-border-subtle rounded-sm p-sm flex items-center justify-between">
                <span className="font-body text-body-sm text-text-primary">Gold ETF (GLD)</span>
                <span className="font-mono text-mono-sm text-text-primary">{active.mix.gold}</span>
              </div>
              <div className="bg-dark-surface border border-border-subtle rounded-sm p-sm flex items-center justify-between">
                <span className="font-body text-body-sm text-btc-orange">Bitcoin Sleeve (IBIT)</span>
                <span className="font-mono text-mono-sm text-btc-orange">{active.mix.btc}</span>
              </div>
            </div>
          </div>
        </aside>
      </main>

      {/* Bottom Governance Stance Comparison */}
      <section aria-label="Governance Stance Comparison" className="bg-dark-surface-container px-md py-md">
        <div className="flex flex-wrap items-center justify-between gap-sm mb-sm">
          <h2 className="font-title text-title-sm text-text-primary">
            Endowment Policy Stance Comparison (Drawdown Budget ≤ {tolStr} pp)
          </h2>
          <span className="font-label text-label-sm text-text-muted tabular-nums">
            {maxAllowedPct}% BTC Highest Allocation Inside Policy Limit
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-md items-stretch">
          {(['0', '4', '6'] as SleeveWeight[]).map((w) => {
            const item = CHECK4_WEIGHTS[w];
            const isSelected = weight === w;
            const itemBreach = CHECK4_DELTA_DD_NUM[w] > maxDdTolerancePp + 1e-9;
            const title = w === '0' ? 'SELL (0% BTC)' : w === '4' ? 'HOLD (4% BTC)' : 'BUY (6% BTC)';
            return (
              <article
                key={w}
                onClick={() => setWeight(w)}
                className={`bg-dark-surface border rounded-md p-md cursor-pointer transition-colors duration-state-change ${
                  isSelected ? 'border-primary' : 'border-border-subtle hover:border-border-strong'
                }`}
              >
                <header className="flex items-center justify-between mb-sm">
                  <h3 className="font-label text-label-md text-text-primary">{title}</h3>
                  {w === '0' ? (
                    <span className="font-label text-label-sm text-text-muted">BASELINE</span>
                  ) : itemBreach ? (
                    <span className="font-label text-label-sm px-xs py-xs rounded-sm bg-negative-container text-negative whitespace-nowrap">
                      BREACH
                    </span>
                  ) : (
                    <span className="font-label text-label-sm px-xs py-xs rounded-sm bg-positive-container text-positive whitespace-nowrap">
                      WITHIN LIMIT
                    </span>
                  )}
                </header>
                <div className="grid grid-cols-3 gap-sm pt-sm border-t border-border-subtle tabular-nums">
                  <div>
                    <div className="font-label text-label-sm text-text-muted">Max DD</div>
                    <div className={`font-body text-body-md ${itemBreach ? 'text-negative' : 'text-text-primary'}`}>
                      {item.maxDd}
                    </div>
                  </div>
                  <div>
                    <div className="font-label text-label-sm text-text-muted">ΔMax DD</div>
                    <div
                      className={`font-body text-body-md ${
                        itemBreach ? 'text-negative' : w === '0' ? 'text-text-muted' : 'text-positive'
                      }`}
                    >
                      {item.deltaDd}
                    </div>
                  </div>
                  <div>
                    <div className="font-label text-label-sm text-text-muted">Sharpe</div>
                    <div className={`font-body text-body-md ${w === '4' ? 'text-positive' : 'text-text-primary'}`}>
                      {item.sharpe}
                    </div>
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
