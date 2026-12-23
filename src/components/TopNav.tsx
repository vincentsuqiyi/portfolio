import { CandlestickChart, Vote } from 'lucide-react';
import {
  formatShortDate,
  STANCE_SIMULATIONS,
  StanceId,
  TAB_ITEMS,
  TabId,
} from '../data/terminalData';

interface TopNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  votedStance: StanceId | null;
  meetingDate: string;
  onOpenVote: () => void;
}

const TAB_STATUS: Partial<Record<TabId, { label: string; positive: boolean }>> = {
  check1: { label: 'FAIL', positive: false },
  check2: { label: 'FAIL', positive: false },
  check3: { label: 'PASS', positive: true },
  check4: { label: 'LIMIT OK', positive: true },
};

export function TopNav({
  activeTab,
  onSelectTab,
  votedStance,
  meetingDate,
  onOpenVote,
}: TopNavProps) {
  const shortMeeting = formatShortDate(meetingDate);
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
              Northbridge
            </span>
          </button>

          <div className="h-4 w-px bg-border-subtle hidden sm:block shrink-0" />

          <div className="hidden sm:inline-flex items-center gap-xs px-sm py-xs rounded-sm bg-dark-surface border border-border-subtle whitespace-nowrap shrink-0">
            <span className="w-2 h-2 rounded-full bg-btc-orange shrink-0" aria-hidden="true" />
            <span className="font-mono text-mono-sm text-text-primary">BTC / GLD / SP500TR</span>
            <span className="font-label text-label-sm text-text-muted hidden xl:inline">
              — Northbridge University Endowment
            </span>
          </div>
        </div>

        <div className="flex items-center gap-sm shrink-0">
          <div className="hidden lg:inline-flex items-center gap-xs px-sm py-xs rounded-sm bg-dark-surface border border-border-subtle tabular-nums whitespace-nowrap">
            <span className="font-label text-label-sm text-text-muted">Train: 2018–22</span>
            <span className="text-border-strong">|</span>
            <span className="font-label text-label-sm text-text-muted">Test: 2023–Oct 26</span>
            <span className="text-border-strong">|</span>
            <span className="font-label text-label-sm text-positive">Live: Nov 26</span>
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
            const status = TAB_STATUS[tab.id];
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
