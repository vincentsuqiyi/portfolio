import { useEffect, useState } from 'react';
import { Calendar, Check, Copy, ExternalLink, X } from 'lucide-react';
import {
  buildClientMemo,
  buildEirStatement,
  calculateTradingDays,
  DECISION_CHECKLIST,
  DEFAULT_MEETING_DATE,
  formatLongDate,
  HORIZON_START_DATE,
  STANCE_SIMULATIONS,
  StanceId,
  TabId,
} from '../data/terminalData';

interface VoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentStance: StanceId;
  votedStance: StanceId | null;
  meetingDate: string;
  onChangeMeetingDate: (isoDate: string) => void;
  onSubmitVote: (stance: StanceId, note: string, meetingDate: string) => void;
  onClearVote: () => void;
  onNavigateTab: (tab: TabId) => void;
  savedNote: string;
}

const STANCE_OPTIONS: { id: StanceId; deltaDd: string; ruleText: string; rulePositive: boolean }[] = [
  { id: 'sell', deltaDd: '0.00 pp', ruleText: 'BASELINE', rulePositive: true },
  { id: 'hold', deltaDd: '+0.74 pp', ruleText: 'RECOMMENDED · WITHIN LIMIT', rulePositive: true },
  { id: 'buy', deltaDd: '+1.18 pp', ruleText: 'BREACHES ≤ 1.00 pp LIMIT', rulePositive: false },
];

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
  onSubmitVote,
  onClearVote,
  onNavigateTab,
  savedNote,
}: VoteModalProps) {
  const [selected, setSelected] = useState<StanceId>(votedStance ?? currentStance);
  const [draftDate, setDraftDate] = useState(meetingDate);
  const [note, setNote] = useState(savedNote);
  const [viewMode, setViewMode] = useState<'briefing' | 'memo'>('briefing');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelected(votedStance ?? currentStance);
      setDraftDate(meetingDate);
      setNote(savedNote);
      setViewMode('briefing');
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
  const eir = buildEirStatement(selected, draftDate);
  const memoText = buildClientMemo(selected, draftDate);
  const passingCount = DECISION_CHECKLIST.filter((r) => r.pass).length;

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
              Committee Decision Briefing &amp; Vote — Northbridge University Endowment
            </h2>
            <p className="font-body text-body-sm text-text-muted mt-0.5 tabular-nums">
              All 4 check verdicts, EIR executive summary, editable meeting date, and committee ballot.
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
                    {passingCount} / {DECISION_CHECKLIST.length} PASS
                  </span>
                </div>
                <div className="divide-y divide-border-subtle">
                  {DECISION_CHECKLIST.map((row) => (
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
                  <p className="font-body text-body-sm text-text-muted">
                    <span className="text-text-primary font-semibold">Rule: </span>
                    BUY requires Checks 1 &amp; 2 passing in both eras. SELL triggers if Check 2 fails
                    and HOLD exceeds 1.00 pp deeper drawdown. Otherwise{' '}
                    <span className="text-positive font-semibold">HOLD (4% Bitcoin)</span>.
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
              {STANCE_OPTIONS.map((opt) => {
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
