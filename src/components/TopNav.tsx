import { CandlestickChart, Vote } from 'lucide-react';
import { STANCE_SIMULATIONS, StanceId, TAB_ITEMS, TabId } from '../data/terminalData';

interface TopNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  votedStance: StanceId | null;
  onOpenVote: () => void;
}

export function TopNav({ activeTab, onSelectTab, votedStance, onOpenVote }: TopNavProps) {
  const voteLabel = votedStance
    ? `Voted: ${votedStance.toUpperCase()} ${STANCE_SIMULATIONS[votedStance].weightPct}% BTC`
    : 'Vote: 29 Jan 2027';

  return (
    <header className="h-12 min-h-12 bg-dark-surface-container border-b border-border-subtle px-md flex items-center justify-between gap-sm shrink-0">
      {/* Left: Brand Logo + Active Analysis Selector */}
      <div className="flex items-center gap-sm shrink-0">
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

        <div className="h-4 w-px bg-border-subtle hidden sm:block" />

        <div className="hidden sm:inline-flex items-center gap-xs px-sm py-xs rounded-sm bg-dark-surface border border-border-subtle whitespace-nowrap">
          <span className="w-2 h-2 rounded-full bg-btc-orange shrink-0" aria-hidden="true" />
          <span className="font-mono text-mono-sm text-text-primary">BTC / GLD / SP500TR</span>
          <span className="font-label text-label-sm text-text-muted hidden 2xl:inline">
            — Northbridge Capstone
          </span>
        </div>
      </div>

      {/* Center: Tab Navigation */}
      <nav aria-label="Research Checks" className="flex items-center min-w-0 overflow-x-auto">
        <div role="tablist" aria-label="Terminal Modules" className="flex items-center gap-xs">
          {TAB_ITEMS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                id={`nav-${tab.id}`}
                aria-selected={isActive}
                onClick={() => onSelectTab(tab.id)}
                className={`whitespace-nowrap shrink-0 px-sm py-xs rounded-sm text-label-sm font-label transition-colors duration-state-change cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary border ${
                  isActive
                    ? 'bg-dark-surface-elevated text-text-primary border-border-strong'
                    : 'text-text-muted hover:text-text-primary hover:bg-dark-surface border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Right: Date Split + Primary Vote Button */}
      <div className="flex items-center gap-sm shrink-0">
        <div className="hidden xl:inline-flex items-center gap-xs px-sm py-xs rounded-sm bg-dark-surface border border-border-subtle tabular-nums whitespace-nowrap">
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
          className={`inline-flex items-center gap-xs px-sm py-xs rounded-sm border transition-opacity duration-state-change cursor-pointer tabular-nums whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
            votedStance
              ? 'bg-positive-container text-positive border-positive/50 hover:opacity-90'
              : 'bg-primary text-on-primary border-primary hover:opacity-90'
          }`}
        >
          <Vote className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="font-label text-label-sm">{voteLabel}</span>
        </button>
      </div>
    </header>
  );
}
