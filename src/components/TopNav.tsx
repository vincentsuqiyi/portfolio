import { useEffect, useRef, useState } from 'react';
import { CalendarRange, CandlestickChart, ChevronDown, SlidersHorizontal, Vote } from 'lucide-react';
import {
  DataSplitConfig,
  EvaluatedChecks,
  formatCompactRange,
  formatShortDate,
  isDefaultDataSplit,
  isDefaultPolicy,
  LiveStatsSummary,
  PolicyConfig,
  STANCE_SIMULATIONS,
  StanceId,
  TAB_ITEMS,
  TabId,
} from '../data/terminalData';
import { DataSplitEditor } from './DataSplitEditor';
import { PolicySettingsEditor } from './PolicySettingsEditor';
import type { LiveDataset } from '../lib/marketData';

interface TopNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  votedStance: StanceId | null;
  meetingDate: string;
  dataSplit: DataSplitConfig;
  onChangeDataSplit: (next: DataSplitConfig) => void;
  policy: PolicyConfig;
  onChangePolicy: (next: PolicyConfig) => void;
  evaluatedChecks: EvaluatedChecks;
  liveSummary: LiveStatsSummary | null;
  liveDataset: LiveDataset | null;
  downloading: boolean;
  downloadError: string | null;
  onDownloadLatest: (endIso?: string) => Promise<void>;
  onImportCsv: (dataset: LiveDataset) => void;
  onClearLiveData: () => void;
  onOpenVote: () => void;
}

export function TopNav({
  activeTab,
  onSelectTab,
  votedStance,
  meetingDate,
  dataSplit,
  onChangeDataSplit,
  policy,
  onChangePolicy,
  evaluatedChecks,
  liveSummary,
  liveDataset,
  downloading,
  downloadError,
  onDownloadLatest,
  onImportCsv,
  onClearLiveData,
  onOpenVote,
}: TopNavProps) {
  const [splitOpen, setSplitOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const splitRef = useRef<HTMLDivElement>(null);
  const rulesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!splitOpen && !rulesOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (splitOpen && splitRef.current && !splitRef.current.contains(e.target as Node)) {
        setSplitOpen(false);
      }
      if (rulesOpen && rulesRef.current && !rulesRef.current.contains(e.target as Node)) {
        setRulesOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSplitOpen(false);
        setRulesOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [splitOpen, rulesOpen]);

  const tabStatus: Partial<Record<TabId, { label: string; positive: boolean }>> = {
    check1: {
      label: evaluatedChecks.check1OverallPass ? 'PASS' : 'FAIL',
      positive: evaluatedChecks.check1OverallPass,
    },
    check2: {
      label: evaluatedChecks.check2OverallPass ? 'PASS' : 'FAIL',
      positive: evaluatedChecks.check2OverallPass,
    },
    check3: {
      label: evaluatedChecks.check3Pass ? 'PASS' : 'FAIL',
      positive: evaluatedChecks.check3Pass,
    },
    check4: {
      label: evaluatedChecks.holdWithinLimit ? 'LIMIT OK' : 'BREACH',
      positive: evaluatedChecks.holdWithinLimit,
    },
  };

  const shortMeeting = formatShortDate(meetingDate);
  const trainCompact = formatCompactRange(dataSplit.trainStart, dataSplit.trainEnd);
  const testCompact = formatCompactRange(dataSplit.testStart, dataSplit.testEnd);
  const isCustomSplit = !isDefaultDataSplit(dataSplit);
  const isCustomPolicy = !isDefaultPolicy(policy);
  const voteLabel = votedStance
    ? `Voted: ${votedStance.toUpperCase()} ${STANCE_SIMULATIONS[votedStance].weightPct}% · ${shortMeeting}`
    : `Vote: ${shortMeeting}`;

  return (
    <header className="bg-dark-surface-container border-b border-border-subtle shrink-0 sticky top-0 z-30">
      {/* Row 1: Brand, Date Split & Primary Vote Button (never overlaps tabs) */}
      <div className="h-11 px-md flex items-center justify-between gap-md border-b border-border-subtle">
        <div className="flex items-center gap-sm min-w-0">
          <button
            type="button"
            onClick={() => onSelectTab('overview')}
            className="flex items-center gap-xs shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-sm"
          >
            <div className="w-6 h-6 rounded-sm bg-primary flex items-center justify-center text-on-primary">
              <CandlestickChart className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
            <span className="font-label text-label-md font-semibold text-text-primary whitespace-nowrap">
              CDAR 2026 Capstone
            </span>
          </button>

          <div className="h-4 w-px bg-border-subtle hidden sm:block shrink-0" />

          <div className="hidden sm:inline-flex items-center gap-xs px-sm py-xs rounded-sm bg-dark-surface border border-border-subtle whitespace-nowrap shrink-0">
            <span className="w-2 h-2 rounded-full bg-btc-orange shrink-0" aria-hidden="true" />
            <span className="font-mono text-mono-sm text-text-primary">BTC / GLD / SP500TR</span>
            <span className="font-label text-label-sm text-text-muted hidden xl:inline">
              — Northbridge Endowment
            </span>
          </div>
        </div>

        <div className="flex items-center gap-sm shrink-0">
          <div ref={splitRef} className="relative">
            <button
              type="button"
              id="data-split-btn"
              aria-expanded={splitOpen}
              aria-haspopup="dialog"
              onClick={() => {
                setRulesOpen(false);
                setSplitOpen((v) => !v);
              }}
              title="Click to edit Training & Test data date ranges"
              className={`inline-flex items-center gap-xs px-sm py-xs rounded-sm border transition-colors cursor-pointer tabular-nums whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary ${
                splitOpen || isCustomSplit
                  ? 'bg-dark-surface-elevated border-primary text-text-primary'
                  : 'bg-dark-surface border-border-subtle text-text-muted hover:text-text-primary hover:border-border-strong'
              }`}
            >
              <CalendarRange className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
              {liveDataset && (
                <span
                  className="w-1.5 h-1.5 rounded-full bg-positive shrink-0"
                  title={`Live data loaded through ${liveDataset.latestDate}`}
                  aria-label="Live data active"
                />
              )}
              <span className="hidden md:inline font-label text-label-sm">
                <span className="text-text-muted">Train:</span>{' '}
                <span className="text-text-primary">{trainCompact}</span>
              </span>
              <span className="hidden md:inline text-border-strong">|</span>
              <span className="hidden md:inline font-label text-label-sm">
                <span className="text-text-muted">Test:</span>{' '}
                <span className="text-positive">{testCompact}</span>
              </span>
              <span className="md:hidden font-label text-label-sm text-text-primary">Split</span>
              <ChevronDown className={`w-3.5 h-3.5 text-text-muted transition-transform ${splitOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>

            {splitOpen && (
              <div
                role="dialog"
                aria-label="Configure Training and Test Date Ranges"
                className="fixed sm:absolute right-md sm:right-0 left-md sm:left-auto top-12 sm:top-full sm:mt-1.5 sm:w-[500px] z-50 bg-dark-surface-container border border-border-strong rounded-md p-md shadow-xl max-h-[82vh] overflow-y-auto"
              >
                <div className="flex items-center justify-between mb-sm pb-xs border-b border-border-subtle">
                  <div>
                    <h2 className="font-label text-label-md font-semibold text-text-primary">
                      Training &amp; Test Data Split
                    </h2>
                    <p className="font-body text-[11px] text-text-muted">
                      Download live data through today &amp; adjust date windows
                    </p>
                  </div>
                  {(isCustomSplit || liveDataset) && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-primary/15 text-primary border border-primary/30 whitespace-nowrap">
                      {liveDataset ? 'LIVE DATA' : 'CUSTOM'}
                    </span>
                  )}
                </div>
                <DataSplitEditor
                  value={dataSplit}
                  onApply={(next) => onChangeDataSplit(next)}
                  liveDataset={liveDataset}
                  downloading={downloading}
                  downloadError={downloadError}
                  onDownloadLatest={onDownloadLatest}
                  onImportCsv={onImportCsv}
                  onClearLiveData={onClearLiveData}
                  onClose={() => setSplitOpen(false)}
                />
              </div>
            )}
          </div>

          <div ref={rulesRef} className="relative">
            <button
              type="button"
              id="policy-rules-btn"
              aria-expanded={rulesOpen}
              aria-haspopup="dialog"
              onClick={() => {
                setSplitOpen(false);
                setRulesOpen((v) => !v);
              }}
              title="Configure committee tolerance & check thresholds"
              className={`inline-flex items-center gap-xs px-sm py-xs rounded-sm border transition-colors cursor-pointer tabular-nums whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary ${
                rulesOpen || isCustomPolicy
                  ? 'bg-dark-surface-elevated border-primary text-text-primary'
                  : 'bg-dark-surface border-border-subtle text-text-muted hover:text-text-primary hover:border-border-strong'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
              <span className="hidden lg:inline font-label text-label-sm">
                <span className="text-text-muted">Limit:</span>{' '}
                <span className="text-text-primary">{policy.maxDdTolerancePp.toFixed(2)} pp</span>
              </span>
              <span className="lg:hidden font-label text-label-sm text-text-primary">Rules</span>
              <ChevronDown className={`w-3.5 h-3.5 text-text-muted transition-transform ${rulesOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>

            {rulesOpen && (
              <div
                role="dialog"
                aria-label="Configure Committee Policy Rules"
                className="fixed sm:absolute right-md sm:right-0 left-md sm:left-auto top-12 sm:top-full sm:mt-1.5 sm:w-[480px] z-50 bg-dark-surface-container border border-border-strong rounded-md p-md shadow-xl max-h-[82vh] overflow-y-auto"
              >
                <div className="flex items-center justify-between mb-sm pb-xs border-b border-border-subtle">
                  <div>
                    <h2 className="font-label text-label-md font-semibold text-text-primary">
                      Committee Policy Rules &amp; Tolerances
                    </h2>
                    <p className="font-body text-[11px] text-text-muted">
                      Adjust thresholds to see Checks 1–4 pass or fail live
                    </p>
                  </div>
                  {isCustomPolicy && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-primary/15 text-primary border border-primary/30 whitespace-nowrap">
                      CUSTOM
                    </span>
                  )}
                </div>
                <PolicySettingsEditor
                  value={policy}
                  onChange={onChangePolicy}
                  liveSummary={liveSummary}
                />
              </div>
            )}
          </div>

          <button
            id="vote-action-btn"
            type="button"
            onClick={onOpenVote}
            className={`inline-flex items-center gap-xs px-md py-xs rounded-sm border transition-opacity duration-state-change cursor-pointer tabular-nums whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
              votedStance
                ? 'bg-positive-container text-positive border-positive/50 hover:opacity-90'
                : 'bg-primary text-on-primary border-primary hover:opacity-90'
            }`}
          >
            <Vote className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="font-label text-label-sm font-medium">{voteLabel}</span>
          </button>
        </div>
      </div>

      {/* Row 2: Dedicated full-width navigation strip so Checks 1–4 are always visible & easy to click */}
      <nav
        aria-label="Research Checks"
        className="px-md py-1.5 flex items-center gap-xs overflow-x-auto bg-dark-surface/60"
      >
        <div role="tablist" aria-label="Terminal Modules" className="flex items-center gap-sm">
          {TAB_ITEMS.map((tab) => {
            const isActive = activeTab === tab.id;
            const status = tabStatus[tab.id];
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                id={`nav-${tab.id}`}
                aria-selected={isActive}
                onClick={() => onSelectTab(tab.id)}
                className={`inline-flex items-center gap-xs whitespace-nowrap shrink-0 px-md py-1.5 rounded-sm font-label text-label-sm transition-colors duration-state-change cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary border ${
                  isActive
                    ? 'bg-dark-surface-elevated text-text-primary border-primary font-medium'
                    : 'bg-dark-surface-container/60 text-text-muted hover:text-text-primary hover:bg-dark-surface-elevated border-border-subtle'
                }`}
              >
                <span>{tab.label}</span>
                {status && (
                  <span
                    className={`font-mono text-[10px] leading-none px-1 py-0.5 rounded-sm ${
                      status.positive
                        ? 'bg-positive-container text-positive'
                        : 'bg-negative-container text-negative'
                    }`}
                  >
                    {status.label}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
