import { useMemo, useState } from 'react';
import { ArrowUpDown, Search } from 'lucide-react';
import {
  BTC_POSITIVE_EXCEPTIONS,
  classifyCrisisBySplit,
  CRISES_DATA,
  DataSplitConfig,
  formatCompactRange,
  SHOCK_TAXONOMY,
} from '../data/terminalData';

interface CrisesTabProps {
  dataSplit: DataSplitConfig;
}

type CrisisFilter = 'all' | 'train' | 'test' | 'btcpos';
type SortKey = 'id' | 'vix' | 'btc' | 'gld' | 'spx' | 'spread';

function fmtPct(v: number) {
  return `${v >= 0 ? '+' : ''}${v.toFixed(1)}%`;
}

export function CrisesTab({ dataSplit }: CrisesTabProps) {
  const [filter, setFilter] = useState<CrisisFilter>('all');
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('id');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'id' ? 'asc' : 'desc');
    }
  };

  const trainCompact = formatCompactRange(dataSplit.trainStart, dataSplit.trainEnd);
  const testCompact = formatCompactRange(dataSplit.testStart, dataSplit.testEnd);

  const classified = useMemo(
    () => CRISES_DATA.map((c) => ({ ...c, splitPeriod: classifyCrisisBySplit(c, dataSplit) })),
    [dataSplit]
  );

  const trainCount = useMemo(
    () => classified.filter((c) => c.splitPeriod === 'train').length,
    [classified]
  );
  const testCount = useMemo(
    () => classified.filter((c) => c.splitPeriod === 'test').length,
    [classified]
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = classified.filter((c) => {
      if (filter === 'train' && c.splitPeriod !== 'train') return false;
      if (filter === 'test' && c.splitPeriod !== 'test') return false;
      if (filter === 'btcpos' && c.btc <= 0) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.win.toLowerCase().includes(q)) return false;
      return true;
    });

    return [...filtered].sort((a, b) => {
      const av = sortKey === 'spread' ? a.btc - a.gld : a[sortKey];
      const bv = sortKey === 'spread' ? b.btc - b.gld : b[sortKey];
      return sortDir === 'asc' ? av - bv : bv - av;
    });
  }, [classified, filter, query, sortKey, sortDir]);

  const filterButtons: { id: CrisisFilter; label: string }[] = [
    { id: 'all', label: 'All (21)' },
    { id: 'train', label: `Train ${trainCompact} (${trainCount})` },
    { id: 'test', label: `Test ${testCompact} (${testCount})` },
    { id: 'btcpos', label: 'BTC Positive (3)' },
  ];

  return (
    <>
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 border-b border-border-subtle">
        {/* Main Crisis Ledger */}
        <section
          aria-label="21 Crises Empirical Ledger"
          className="lg:col-span-8 xl:col-span-9 flex flex-col lg:border-r border-border-subtle bg-dark-surface min-w-0"
        >
          {/* Toolbar */}
          <div className="px-md py-sm bg-dark-surface-container border-b border-border-subtle flex flex-wrap items-center justify-between gap-sm">
            <div className="flex items-center gap-md flex-wrap">
              <div className="flex items-center gap-xs">
                <h1 className="font-title text-title-sm text-text-primary">
                  21 Crises — Full Crisis-by-Crisis Ledger (2018–2026)
                </h1>
                <span className="font-label text-label-sm px-xs py-xs rounded-sm bg-negative-container text-negative whitespace-nowrap">
                  3 / 21 BTC POSITIVE
                </span>
              </div>

              <div
                className="inline-flex items-center bg-dark-surface rounded-sm border border-border-subtle p-xs gap-xs tabular-nums"
                role="group"
                aria-label="Crisis Filter"
              >
                {filterButtons.map((btn) => {
                  const active = filter === btn.id;
                  return (
                    <button
                      key={btn.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setFilter(btn.id)}
                      className={`px-sm py-xs rounded-sm font-label text-label-sm transition-colors duration-state-change cursor-pointer whitespace-nowrap border ${
                        active
                          ? 'bg-dark-surface-elevated text-text-primary border-border-strong'
                          : 'text-text-muted hover:text-text-primary border-transparent'
                      }`}
                    >
                      {btn.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-sm">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-text-muted absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter episode..."
                  aria-label="Filter crisis episodes"
                  className="pl-7 pr-sm py-xs w-40 rounded-sm bg-dark-surface border border-border-subtle font-body text-body-sm text-text-primary placeholder:text-text-muted/70 focus:outline-none focus:border-primary"
                />
              </div>
              <span className="font-label text-label-sm text-text-muted tabular-nums whitespace-nowrap">
                Showing {rows.length} of 21 episodes
              </span>
            </div>
          </div>

          {/* Full Table */}
          <div className="flex-1 overflow-auto p-md">
            <div className="border border-border-subtle rounded-sm overflow-x-auto bg-dark-surface">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-border-subtle bg-dark-surface-container">
                    <th scope="col" className="px-sm py-xs text-text-muted">
                      <button
                        type="button"
                        onClick={() => toggleSort('id')}
                        className="inline-flex items-center gap-xs font-label text-label-sm cursor-pointer hover:text-text-primary"
                      >
                        # <ArrowUpDown className="w-3 h-3 opacity-60" />
                      </button>
                    </th>
                    <th scope="col" className="px-sm py-xs text-text-muted font-label text-label-sm">
                      Crisis Episode
                    </th>
                    <th scope="col" className="px-sm py-xs text-text-muted font-label text-label-sm">
                      Window
                    </th>
                    <th scope="col" className="px-sm py-xs text-right text-text-muted">
                      <button
                        type="button"
                        onClick={() => toggleSort('vix')}
                        className="inline-flex items-center justify-end gap-xs font-label text-label-sm cursor-pointer hover:text-text-primary ml-auto"
                      >
                        VIX Peak <ArrowUpDown className="w-3 h-3 opacity-60" />
                      </button>
                    </th>
                    <th scope="col" className="px-sm py-xs text-right text-btc-orange">
                      <button
                        type="button"
                        onClick={() => toggleSort('btc')}
                        className="inline-flex items-center justify-end gap-xs font-label text-label-sm cursor-pointer hover:opacity-80 ml-auto"
                      >
                        BTC-USD <ArrowUpDown className="w-3 h-3 opacity-60" />
                      </button>
                    </th>
                    <th scope="col" className="px-sm py-xs text-right text-text-primary">
                      <button
                        type="button"
                        onClick={() => toggleSort('gld')}
                        className="inline-flex items-center justify-end gap-xs font-label text-label-sm cursor-pointer hover:opacity-80 ml-auto"
                      >
                        GLD <ArrowUpDown className="w-3 h-3 opacity-60" />
                      </button>
                    </th>
                    <th scope="col" className="px-sm py-xs text-right text-sp500-teal">
                      <button
                        type="button"
                        onClick={() => toggleSort('spx')}
                        className="inline-flex items-center justify-end gap-xs font-label text-label-sm cursor-pointer hover:opacity-80 ml-auto"
                      >
                        ^SP500TR <ArrowUpDown className="w-3 h-3 opacity-60" />
                      </button>
                    </th>
                    <th scope="col" className="px-sm py-xs text-right text-text-muted">
                      <button
                        type="button"
                        onClick={() => toggleSort('spread')}
                        className="inline-flex items-center justify-end gap-xs font-label text-label-sm cursor-pointer hover:text-text-primary ml-auto"
                      >
                        BTC–GLD <ArrowUpDown className="w-3 h-3 opacity-60" />
                      </button>
                    </th>
                    <th scope="col" className="px-sm py-xs text-right text-text-muted font-label text-label-sm">
                      Hedge
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle tabular-nums">
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-md py-xl text-center">
                        <p className="font-body text-body-sm text-text-muted mb-sm">
                          No crisis episodes match "{query}".
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setQuery('');
                            setFilter('all');
                          }}
                          className="px-sm py-xs rounded-sm border border-border-strong bg-dark-surface-elevated text-text-primary font-label text-label-sm cursor-pointer"
                        >
                          Reset Filters
                        </button>
                      </td>
                    </tr>
                  ) : (
                    rows.map((c) => {
                      const spread = c.btc - c.gld;
                      const isPass = c.btc > 0;
                      return (
                        <tr
                          key={c.id}
                          className="hover:bg-dark-surface-elevated transition-colors duration-state-change"
                        >
                          <td className="px-sm py-xs font-mono text-mono-sm text-text-muted">
                            {String(c.id).padStart(2, '0')}
                          </td>
                          <td className="px-sm py-xs font-body text-body-sm text-text-primary">
                            {c.name}
                          </td>
                          <td className="px-sm py-xs font-label text-label-sm text-text-muted whitespace-nowrap">
                            {c.win}
                          </td>
                          <td className="px-sm py-xs text-right font-body text-body-sm text-text-primary">
                            {c.vix.toFixed(1)}
                          </td>
                          <td
                            className={`px-sm py-xs text-right font-body text-body-sm ${
                              c.btc >= 0 ? 'text-positive' : 'text-negative'
                            }`}
                          >
                            {fmtPct(c.btc)}
                          </td>
                          <td
                            className={`px-sm py-xs text-right font-body text-body-sm ${
                              c.gld >= 0 ? 'text-positive' : 'text-negative'
                            }`}
                          >
                            {fmtPct(c.gld)}
                          </td>
                          <td className="px-sm py-xs text-right font-body text-body-sm text-negative">
                            {fmtPct(c.spx)}
                          </td>
                          <td
                            className={`px-sm py-xs text-right font-body text-body-sm ${
                              spread >= 0 ? 'text-positive' : 'text-negative'
                            }`}
                          >
                            {spread >= 0 ? '+' : ''}
                            {spread.toFixed(1)} pp
                          </td>
                          <td className="px-sm py-xs text-right">
                            <span
                              className={`font-label text-label-sm px-xs py-xs rounded-sm ${
                                isPass
                                  ? 'bg-positive-container text-positive'
                                  : 'bg-negative-container text-negative'
                              }`}
                            >
                              {isPass ? 'PASS' : 'FAIL'}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Right Sidebar */}
        <aside
          aria-label="21 Crises Summary"
          className="lg:col-span-4 xl:col-span-3 bg-dark-surface-container flex flex-col divide-y divide-border-subtle"
        >
          <div className="p-md">
            <article className="bg-dark-surface border border-border-subtle rounded-md p-md">
              <header className="flex items-center justify-between mb-xs">
                <h2 className="font-label text-label-sm text-text-muted">Crisis Hedge Scorecard</h2>
                <span className="font-label text-label-sm px-xs py-xs rounded-sm bg-negative-container text-negative">
                  14.3% WIN
                </span>
              </header>
              <p className="font-headline text-headline-md text-text-primary mb-xs">
                Gold Beats BTC in 18 / 21
              </p>
              <p className="font-body text-body-sm text-text-muted">
                Gold delivered positive crisis returns in 17 of 21 equity stress windows (+2.1%
                mean). Bitcoin was positive in only 3 windows (-18.4% mean).
              </p>
            </article>
          </div>

          <div className="p-md">
            <div className="flex items-center justify-between mb-sm">
              <h2 className="font-label text-label-md text-text-primary">Shock Taxonomy Breakdown</h2>
              <span className="font-label text-label-sm text-text-muted">BTC Avg</span>
            </div>
            <div className="space-y-sm tabular-nums">
              {SHOCK_TAXONOMY.map((item) => (
                <div
                  key={item.name}
                  className="bg-dark-surface border border-border-subtle rounded-sm p-sm flex items-center justify-between"
                >
                  <div>
                    <div className="font-body text-body-sm text-text-primary">{item.name}</div>
                    <div className="font-label text-label-sm text-text-muted">{item.detail}</div>
                  </div>
                  <span
                    className={`font-mono text-mono-sm ${
                      item.positive ? 'text-positive' : 'text-negative'
                    }`}
                  >
                    {item.btcAvg}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-md flex-1">
            <div className="flex items-center justify-between mb-sm">
              <h2 className="font-label text-label-md text-text-primary">3 BTC-Positive Exceptions</h2>
              <span className="font-label text-label-sm text-positive">PASS</span>
            </div>
            <div className="space-y-sm tabular-nums">
              {BTC_POSITIVE_EXCEPTIONS.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => setFilter((prev) => (prev === 'btcpos' ? 'all' : 'btcpos'))}
                  className="w-full text-left bg-dark-surface border border-border-subtle hover:border-positive/60 rounded-sm p-sm flex items-center justify-between cursor-pointer transition-colors"
                >
                  <div>
                    <div className="font-body text-body-sm text-text-primary">{item.name}</div>
                    <div className="font-label text-label-sm text-text-muted">{item.detail}</div>
                  </div>
                  <span className="font-mono text-mono-sm text-positive">{item.btc}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </main>

      {/* Bottom Aggregate Summary */}
      <section aria-label="21 Crises Aggregate Summary" className="bg-dark-surface-container px-md py-md">
        <div className="flex flex-wrap items-center justify-between gap-sm mb-sm">
          <h2 className="font-title text-title-sm text-text-primary">
            Aggregate 21-Crisis Performance Summary (Jan 2018 – Oct 2026)
          </h2>
          <span className="font-label text-label-sm text-text-muted">
            Empirical Conclusion: Gold Acts as Crisis Hedge; Bitcoin Acts as Risk Asset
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
                <div className="font-label text-label-sm text-text-muted">Win Rate</div>
                <div className="font-body text-body-md text-negative">14.3%</div>
              </div>
              <div>
                <div className="font-label text-label-sm text-text-muted">Mean Return</div>
                <div className="font-body text-body-md text-negative">-18.4%</div>
              </div>
              <div>
                <div className="font-label text-label-sm text-text-muted">Med vs GLD</div>
                <div className="font-body text-body-md text-negative">-19.8 pp</div>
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
                <div className="font-label text-label-sm text-text-muted">Win Rate</div>
                <div className="font-body text-body-md text-positive">81.0%</div>
              </div>
              <div>
                <div className="font-label text-label-sm text-text-muted">Mean Return</div>
                <div className="font-body text-body-md text-positive">+2.1%</div>
              </div>
              <div>
                <div className="font-label text-label-sm text-text-muted">Best Crisis</div>
                <div className="font-body text-body-md text-positive">+8.9%</div>
              </div>
            </div>
          </article>

          <article className="bg-dark-surface border border-border-subtle rounded-md p-md">
            <header className="flex items-center justify-between mb-sm">
              <h3 className="font-label text-label-md text-sp500-teal">S&amp;P 500 (^SP500TR)</h3>
              <span className="font-label text-label-sm text-text-muted">STRESS TRIGGER</span>
            </header>
            <div className="grid grid-cols-3 gap-sm pt-sm border-t border-border-subtle tabular-nums">
              <div>
                <div className="font-label text-label-sm text-text-muted">Mean Return</div>
                <div className="font-body text-body-md text-negative">-11.2%</div>
              </div>
              <div>
                <div className="font-label text-label-sm text-text-muted">Median</div>
                <div className="font-body text-body-md text-negative">-9.8%</div>
              </div>
              <div>
                <div className="font-label text-label-sm text-text-muted">Avg VIX Peak</div>
                <div className="font-body text-body-md text-text-primary">34.6</div>
              </div>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
