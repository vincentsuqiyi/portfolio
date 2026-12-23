import { useEffect, useState } from 'react';
import { Calendar, CalendarRange, Check, ChevronDown, Copy, ExternalLink, SlidersHorizontal, X } from 'lucide-react';
import {
  buildClientMemo,
  buildDecisionChecklist,
  buildEirStatement,
  calculateTradingDays,
  DataSplitConfig,
  DEFAULT_MEETING_DATE,
  evaluatePolicyChecks,
  formatLongDate,
  formatShortRange,
  HORIZON_START_DATE,
  isDefaultDataSplit,
  isDefaultPolicy,
  PolicyConfig,
  STANCE_SIMULATIONS,
  StanceId,
  TabId,
} from '../data/terminalData';
import { DataSplitEditor } from './DataSplitEditor';
import { PolicySettingsEditor } from './PolicySettingsEditor';
import type { LiveAnalytics, LiveDataset } from '../lib/marketData';

interface VoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentStance: StanceId;
  votedStance: StanceId | null;
  meetingDate: string;
  onChangeMeetingDate: (isoDate: string) => void;
  dataSplit: DataSplitConfig;
  onChangeDataSplit: (next: DataSplitConfig) => void;
  policy: PolicyConfig;
  onChangePolicy: (next: PolicyConfig) => void;
  liveDataset: LiveDataset | null;
  liveAnalytics: LiveAnalytics | null;
  downloading: boolean;
  downloadError: string | null;
  onDownloadLatest: (endIso?: string) => Promise<void>;
  onImportCsv: (dataset: LiveDataset) => void;
  onClearLiveData: () => void;
  onSubmitVote: (stance: StanceId, note: string, meetingDate: string) => void;
  onClearVote: () => void;
  onNavigateTab: (tab: TabId) => void;
  savedNote: string;
}

const DATE_PRESETS = [
  { label: '29 Jan 2027 (Default)', iso: '2027-01-29' },
  { label: '26 Feb 2027', iso: '2027-02-26' },
  { label: '31 Mar 2027', iso: '2027-03-31' },
  { label: '30 Jun 2027', iso: '2027-06-30' },
];

export function VoteModal({
  isOpen,
  onClose,
  currentStance,
  votedStance,
  meetingDate,
  onChangeMeetingDate,
  dataSplit,
  onChangeDataSplit,
  policy,
  onChangePolicy,
  liveDataset,
  liveAnalytics,
  downloading,
  downloadError,
  onDownloadLatest,
  onImportCsv,
  onClearLiveData,
  onSubmitVote,
  onClearVote,
  onNavigateTab,
  savedNote,
}: VoteModalProps) {
  const [selected, setSelected] = useState<StanceId>(votedStance ?? currentStance);
  const [draftDate, setDraftDate] = useState(meetingDate);
  const [note, setNote] = useState(savedNote);
  const [viewMode, setViewMode] = useState<'briefing' | 'memo'>('briefing');
  const [splitExpanded, setSplitExpanded] = useState(false);
  const [rulesExpanded, setRulesExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelected(votedStance ?? currentStance);
      setDraftDate(meetingDate);
      setNote(savedNote);
      setViewMode('briefing');
      setSplitExpanded(false);
      setRulesExpanded(false);
      setCopied(false);
    }
  }, [isOpen, votedStance, currentStance, meetingDate, savedNote]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const tradingDays = calculateTradingDays(HORIZON_START_DATE, draftDate);
  const liveSummary = liveAnalytics && liveDataset
    ? {
        latestDate: liveDataset.latestDate,
        train: liveAnalytics.train,
        test: liveAnalytics.test,
        all: liveAnalytics.all,
      }
    : null;
  const ev = evaluatePolicyChecks(policy, liveSummary);
  const tolStr = policy.maxDdTolerancePp.toFixed(2);
  const checklist = buildDecisionChecklist(dataSplit, liveSummary, policy);
  const eir = buildEirStatement(selected, draftDate, dataSplit, liveSummary, policy);
  const memoText = buildClientMemo(selected, draftDate, dataSplit, liveSummary, policy);
  const passingCount = checklist.filter((r) => r.pass).length;
  const customSplit = !isDefaultDataSplit(dataSplit);
  const customPolicy = !isDefaultPolicy(policy);
  const dynamicStanceOptions: { id: StanceId; deltaDd: string; ruleText: string; rulePositive: boolean }[] = [
    {
      id: 'sell',
      deltaDd: '0.00 pp',
      ruleText: ev.recommendedStance === 'sell' ? 'RECOMMENDED · BASELINE' : 'BASELINE',
      rulePositive: true,
    },
    {
      id: 'hold',
      deltaDd: '+0.74 pp',
      ruleText: ev.holdWithinLimit
        ? ev.recommendedStance === 'hold'
          ? `RECOMMENDED · ≤ ${tolStr} pp`
          : `WITHIN ≤ ${tolStr} pp`
        : `BREACHES ≤ ${tolStr} pp LIMIT`,
      rulePositive: ev.holdWithinLimit,
    },
    {
      id: 'buy',
      deltaDd: '+1.18 pp',
      ruleText: ev.buyWithinLimit
        ? ev.recommendedStance === 'buy'
          ? `RECOMMENDED · ≤ ${tolStr} pp`
          : `WITHIN ≤ ${tolStr} pp`
        : `BREACHES ≤ ${tolStr} pp LIMIT`,
      rulePositive: ev.buyWithinLimit,
    },
  ];

  const handleDateUpdate = (nextIso: string) => {
    if (!nextIso) return;
    setDraftDate(nextIso);
    onChangeMeetingDate(nextIso);
  };

  const handleCopy = async () => {
    const content =
      viewMode === 'briefing'
        ? `EVIDENCE. ${eir.evidence}\n\nINTERPRETATION. ${eir.interpretation}\n\nRECOMMENDATION. ${eir.recommendation}`
        : memoText;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted frames
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-md sm:p-lg"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vote-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-dark-surface-container border border-border-strong rounded-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-lg py-md border-b border-border-subtle flex items-start justify-between gap-md shrink-0">
          <div>
            <h2 id="vote-modal-title" className="font-title text-title-sm font-semibold text-text-primary">
              CDAR 2026 Capstone — Committee Briefing &amp; Vote
            </h2>
            <p className="font-body text-body-sm text-text-muted mt-0.5 tabular-nums">
              Northbridge University Endowment · Prepared by Esther Heng, Sheena Poh &amp; Vincent Su
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ballot"
            className="p-xs rounded-sm text-text-muted hover:text-text-primary hover:bg-dark-surface-elevated transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-lg space-y-lg">
          {/* 1. Editable Meeting / Vote Date */}
          <div className="bg-dark-surface border border-border-subtle rounded-md p-md flex flex-col md:flex-row md:items-center justify-between gap-md">
            <div className="flex items-start gap-sm">
              <Calendar className="w-4 h-4 text-primary mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <label htmlFor="meeting-date-input" className="block font-label text-label-md font-semibold text-text-primary">
                  Meeting / Vote Date
                </label>
                <p className="font-body text-body-sm text-text-muted tabular-nums">
                  {formatLongDate(draftDate)} ·{' '}
                  {tradingDays > 0
                    ? `${tradingDays} NYSE trading days from 2 Nov 2026`
                    : 'Choose a date on or after 2 Nov 2026'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-xs">
              <input
                id="meeting-date-input"
                type="date"
                value={draftDate}
                min={HORIZON_START_DATE}
                max="2028-12-31"
                onChange={(e) => handleDateUpdate(e.target.value)}
                className="px-sm py-xs rounded-sm bg-dark-surface-container border border-border-strong font-mono text-mono-sm text-text-primary focus:outline-none focus:border-primary [color-scheme:dark]"
              />
              {DATE_PRESETS.map((p) => (
                <button
                  key={p.iso}
                  type="button"
                  onClick={() => handleDateUpdate(p.iso)}
                  className={`px-sm py-xs rounded-sm border font-label text-label-sm transition-colors cursor-pointer whitespace-nowrap ${
                    draftDate === p.iso
                      ? 'bg-dark-surface-elevated border-primary text-text-primary'
                      : 'bg-dark-surface-container border-border-subtle text-text-muted hover:text-text-primary'
                  }`}
                >
                  {p.iso === DEFAULT_MEETING_DATE ? '29 Jan 27' : p.label.replace(' 2027', ' 27')}
                </button>
              ))}
            </div>
          </div>

          {/* 1b. Collapsible Training & Test Data Split */}
          <div className="bg-dark-surface border border-border-subtle rounded-md overflow-hidden">
            <button
              type="button"
              onClick={() => setSplitExpanded((v) => !v)}
              aria-expanded={splitExpanded}
              className="w-full px-md py-sm flex flex-wrap items-center justify-between gap-sm hover:bg-dark-surface-elevated transition-colors cursor-pointer text-left"
            >
              <div className="flex items-start gap-sm min-w-0">
                <CalendarRange className="w-4 h-4 text-primary mt-0.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="flex items-center gap-xs flex-wrap">
                    <span className="font-label text-label-md font-semibold text-text-primary">
                      Training &amp; Test Date Ranges
                    </span>
                    {customSplit && (
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-primary/15 text-primary border border-primary/30">
                        CUSTOM
                      </span>
                    )}
                  </div>
                  <p className="font-body text-body-sm text-text-muted tabular-nums">
                    Train: <span className="text-text-primary">{formatShortRange(dataSplit.trainStart, dataSplit.trainEnd)}</span>
                    {' · '}
                    Test: <span className="text-positive">{formatShortRange(dataSplit.testStart, dataSplit.testEnd)}</span>
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-xs font-label text-label-sm text-text-muted shrink-0">
                <span>{splitExpanded ? 'Hide' : 'Edit split'}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${splitExpanded ? 'rotate-180' : ''}`} aria-hidden="true" />
              </span>
            </button>
            {splitExpanded && (
              <div className="px-md pb-md pt-sm border-t border-border-subtle bg-dark-surface-container/40">
                <DataSplitEditor
                  value={dataSplit}
                  onApply={(next) => onChangeDataSplit(next)}
                  liveDataset={liveDataset}
                  downloading={downloading}
                  downloadError={downloadError}
                  onDownloadLatest={onDownloadLatest}
                  onImportCsv={onImportCsv}
                  onClearLiveData={onClearLiveData}
                  compact
                />
              </div>
            )}
          </div>

          {/* 1c. Collapsible Committee Policy Tolerances */}
          <div className="bg-dark-surface border border-border-subtle rounded-md overflow-hidden">
            <button
              type="button"
              onClick={() => setRulesExpanded((v) => !v)}
              aria-expanded={rulesExpanded}
              className="w-full px-md py-sm flex flex-wrap items-center justify-between gap-sm hover:bg-dark-surface-elevated transition-colors cursor-pointer text-left"
            >
              <div className="flex items-start gap-sm min-w-0">
                <SlidersHorizontal className="w-4 h-4 text-primary mt-0.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="flex items-center gap-xs flex-wrap">
                    <span className="font-label text-label-md font-semibold text-text-primary">
                      Committee Policy Tolerances
                    </span>
                    {customPolicy && (
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-primary/15 text-primary border border-primary/30">
                        CUSTOM
                      </span>
                    )}
                  </div>
                  <p className="font-body text-body-sm text-text-muted tabular-nums">
                    ΔDD ≤ <span className="text-text-primary">{tolStr} pp</span>
                    {' · '}ρ-gap ≤ <span className="text-text-primary">+{policy.maxRhoMargin.toFixed(2)}</span>
                    {' · '}Crash ≥ <span className="text-text-primary">{policy.minCrisisBtcPct.toFixed(0)}%</span>
                    {' · '}DM α = <span className="text-text-primary">{policy.dmAlpha.toFixed(2)}</span>
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-xs font-label text-label-sm text-text-muted shrink-0">
                <span>{rulesExpanded ? 'Hide' : 'Configure rules'}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${rulesExpanded ? 'rotate-180' : ''}`} aria-hidden="true" />
              </span>
            </button>
            {rulesExpanded && (
              <div className="px-md pb-md pt-sm border-t border-border-subtle bg-dark-surface-container/40">
                <PolicySettingsEditor
                  value={policy}
                  onChange={onChangePolicy}
                  liveSummary={liveSummary}
                  compact
                />
              </div>
            )}
          </div>

          {/* 2. View Toggle: Briefing (4 Checks + EIR) vs Client Memo */}
          <div className="flex flex-wrap items-center justify-between gap-sm">
            <div className="inline-flex items-center bg-dark-surface rounded-sm border border-border-subtle p-xs gap-xs">
              <button
                type="button"
                onClick={() => setViewMode('briefing')}
                className={`px-md py-xs rounded-sm font-label text-label-sm transition-colors cursor-pointer border ${
                  viewMode === 'briefing'
                    ? 'bg-dark-surface-elevated text-text-primary border-border-strong'
                    : 'text-text-muted hover:text-text-primary border-transparent'
                }`}
              >
                4-Check Results &amp; EIR Statement
              </button>
              <button
                type="button"
                onClick={() => setViewMode('memo')}
                className={`px-md py-xs rounded-sm font-label text-label-sm transition-colors cursor-pointer border ${
                  viewMode === 'memo'
                    ? 'bg-dark-surface-elevated text-text-primary border-border-strong'
                    : 'text-text-muted hover:text-text-primary border-transparent'
                }`}
              >
                Client Memo (≤300 words)
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-border-subtle bg-dark-surface text-text-muted hover:text-text-primary hover:border-border-strong font-label text-label-sm transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-positive" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : viewMode === 'briefing' ? 'Copy EIR' : 'Copy Memo'}</span>
            </button>
          </div>

          {viewMode === 'briefing' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-md">
              {/* All 4 Check Results (R script decision_tbl) */}
              <div className="lg:col-span-6 bg-dark-surface border border-border-subtle rounded-md overflow-hidden flex flex-col">
                <div className="px-md py-sm bg-dark-surface-container border-b border-border-subtle flex items-center justify-between">
                  <h3 className="font-label text-label-md font-semibold text-text-primary">
                    Automatic Decision Checklist (4 Checks)
                  </h3>
                  <span className="font-mono text-mono-sm text-text-muted tabular-nums">
                    {passingCount} / {checklist.length} PASS
                  </span>
                </div>
                <div className="divide-y divide-border-subtle">
                  {checklist.map((row) => (
                    <button
                      key={row.check}
                      type="button"
                      onClick={() => {
                        onNavigateTab(row.id);
                        onClose();
                      }}
                      className="w-full text-left px-md py-sm hover:bg-dark-surface-elevated transition-colors flex items-center justify-between gap-sm cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="font-body text-body-sm text-text-primary flex items-center gap-xs">
                          <span className="truncate">{row.check}</span>
                          <ExternalLink className="w-3 h-3 text-text-muted shrink-0" aria-hidden="true" />
                        </div>
                        <div className="font-label text-label-sm text-text-muted tabular-nums mt-0.5">
                          {row.detail}
                        </div>
                      </div>
                      <span
                        className={`font-label text-label-sm px-xs py-0.5 rounded-sm whitespace-nowrap shrink-0 ${
                          row.pass
                            ? 'bg-positive-container text-positive'
                            : 'bg-negative-container text-negative'
                        }`}
                      >
                        {row.statusLabel}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="px-md py-sm border-t border-border-subtle bg-dark-surface-container/50 mt-auto">
                  <p className="font-body text-body-sm text-text-muted tabular-nums">
                    <span className="text-text-primary font-semibold">Rule: </span>
                    BUY requires Checks 1 &amp; 2 passing plus BUY ≤ {tolStr} pp. SELL triggers if HOLD breaches {tolStr} pp. Current rule outcome:{' '}
                    <span className={ev.recommendedStance === 'sell' ? 'text-negative font-semibold' : 'text-positive font-semibold'}>
                      {ev.recommendedStance.toUpperCase()} ({STANCE_SIMULATIONS[ev.recommendedStance].weightPct}% BTC)
                    </span>
                    .
                  </p>
                </div>
              </div>

              {/* EIR Executive Statement (R script Block 8.3) */}
              <div className="lg:col-span-6 bg-dark-surface border border-border-subtle rounded-md overflow-hidden flex flex-col">
                <div className="px-md py-sm bg-dark-surface-container border-b border-border-subtle flex items-center justify-between">
                  <h3 className="font-label text-label-md font-semibold text-text-primary">
                    EIR Executive Summary
                  </h3>
                  <span
                    className={`font-label text-label-sm px-xs py-0.5 rounded-sm whitespace-nowrap ${
                      selected === 'buy'
                        ? 'bg-negative-container text-negative'
                        : 'bg-positive-container text-positive'
                    }`}
                  >
                    {eir.actionLabel}
                  </span>
                </div>
                <div className="p-md space-y-md text-body-sm leading-relaxed">
                  <div>
                    <h4 className="font-mono text-mono-sm text-primary font-semibold mb-1">
                      EVIDENCE
                    </h4>
                    <p className="text-text-primary font-body">{eir.evidence}</p>
                  </div>
                  <div className="pt-sm border-t border-border-subtle">
                    <h4 className="font-mono text-mono-sm text-warning font-semibold mb-1">
                      INTERPRETATION
                    </h4>
                    <p className="text-text-primary font-body">{eir.interpretation}</p>
                  </div>
                  <div className="pt-sm border-t border-border-subtle">
                    <h4 className="font-mono text-mono-sm text-positive font-semibold mb-1">
                      RECOMMENDATION
                    </h4>
                    <p className="text-text-primary font-body">{eir.recommendation}</p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-dark-surface border border-border-subtle rounded-md p-md">
              <pre className="whitespace-pre-wrap font-body text-body-md text-text-primary leading-relaxed">
                {memoText}
              </pre>
            </div>
          )}

          {/* 3. Cast Your Vote Ballot */}
          <div className="space-y-sm pt-sm border-t border-border-subtle">
            <h3 className="font-label text-label-md font-semibold text-text-primary">
              Cast Committee Vote
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-sm">
              {dynamicStanceOptions.map((opt) => {
                const sim = STANCE_SIMULATIONS[opt.id];
                const isSelected = selected === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelected(opt.id)}
                    className={`text-left p-md rounded-sm border transition-colors cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-dark-surface-elevated border-primary'
                        : 'bg-dark-surface border-border-subtle hover:border-border-strong'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-xs mb-xs">
                        <div className="flex items-center gap-xs">
                          <span
                            className={`w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'bg-primary border-primary text-on-primary'
                                : 'border-border-strong bg-dark-surface-container'
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3" />}
                          </span>
                          <span className="font-label text-label-md font-semibold text-text-primary">
                            {sim.title}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`inline-block font-label text-[11px] px-xs py-0.5 rounded-sm mb-xs ${
                          opt.rulePositive
                            ? 'bg-positive-container text-positive'
                            : 'bg-negative-container text-negative'
                        }`}
                      >
                        {opt.ruleText}
                      </span>
                      <p className="font-body text-body-sm text-text-muted">{sim.description}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-sm gap-y-0.5 mt-sm pt-xs border-t border-border-subtle tabular-nums font-mono text-[11px]">
                      <span className="text-text-muted">
                        Med: <span className="text-positive">{sim.median}</span>
                      </span>
                      <span className="text-text-muted">
                        Worst 5%: <span className="text-negative">{sim.worst5}</span>
                      </span>
                      <span className="text-text-muted">
                        ΔDD: <span className={opt.rulePositive ? 'text-text-primary' : 'text-negative'}>{opt.deltaDd}</span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div>
              <label htmlFor="vote-rationale" className="block font-label text-label-sm text-text-muted mb-xs">
                Committee Rationale (optional, saved locally)
              </label>
              <textarea
                id="vote-rationale"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g., Maintain 4% cap pending Q1 2027 liquidity regime check..."
                className="w-full rounded-sm bg-dark-surface border border-border-subtle px-sm py-sm font-body text-body-sm text-text-primary placeholder:text-text-muted/70 focus:outline-none focus:border-primary resize-none"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-lg py-md border-t border-border-subtle bg-dark-surface flex flex-wrap items-center justify-between gap-sm shrink-0">
          <div>
            {votedStance && (
              <button
                type="button"
                onClick={() => {
                  onClearVote();
                  onClose();
                }}
                className="font-label text-label-sm text-text-muted hover:text-negative transition-colors cursor-pointer"
              >
                Clear Vote &amp; Reset Date
              </button>
            )}
          </div>
          <div className="flex items-center gap-sm">
            <button
              type="button"
              onClick={onClose}
              className="px-md py-xs rounded-sm border border-border-subtle bg-dark-surface-container text-text-muted hover:text-text-primary hover:border-border-strong font-label text-label-sm transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onSubmitVote(selected, note.trim(), draftDate);
                onClose();
              }}
              className="px-md py-xs rounded-sm border border-primary bg-primary text-on-primary font-label text-label-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
            >
              Record Vote: {STANCE_SIMULATIONS[selected].title}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
