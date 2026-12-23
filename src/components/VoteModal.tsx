import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { STANCE_SIMULATIONS, StanceId } from '../data/terminalData';

interface VoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentStance: StanceId;
  votedStance: StanceId | null;
  onSubmitVote: (stance: StanceId, note: string) => void;
  onClearVote: () => void;
  savedNote: string;
}

const STANCE_OPTIONS: { id: StanceId; deltaDd: string; ruleText: string; rulePositive: boolean }[] = [
  { id: 'sell', deltaDd: '0.00 pp', ruleText: 'BASELINE', rulePositive: true },
  { id: 'hold', deltaDd: '+0.74 pp', ruleText: 'RECOMMENDED · WITHIN LIMIT', rulePositive: true },
  { id: 'buy', deltaDd: '+1.18 pp', ruleText: 'BREACHES ≤ 1.00 pp LIMIT', rulePositive: false },
];

export function VoteModal({
  isOpen,
  onClose,
  currentStance,
  votedStance,
  onSubmitVote,
  onClearVote,
  savedNote,
}: VoteModalProps) {
  const [selected, setSelected] = useState<StanceId>(votedStance ?? currentStance);
  const [note, setNote] = useState(savedNote);

  useEffect(() => {
    if (isOpen) {
      setSelected(votedStance ?? currentStance);
      setNote(savedNote);
    }
  }, [isOpen, votedStance, currentStance, savedNote]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-lg"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vote-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-dark-surface-container border border-border-strong rounded-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-lg py-md border-b border-border-subtle flex items-center justify-between">
          <div>
            <h2 id="vote-modal-title" className="font-title text-title-sm text-text-primary">
              Committee Ballot — 29 Jan 2027 Allocation Vote
            </h2>
            <p className="font-body text-body-sm text-text-muted mt-0.5">
              Northbridge Endowment BTC Sleeve Policy Decision
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ballot"
            className="p-xs rounded-sm text-text-muted hover:text-text-primary hover:bg-dark-surface-elevated transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-lg space-y-md">
          <div className="space-y-sm">
            {STANCE_OPTIONS.map((opt) => {
              const sim = STANCE_SIMULATIONS[opt.id];
              const isSelected = selected === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelected(opt.id)}
                  className={`w-full text-left p-md rounded-sm border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-dark-surface-elevated border-primary'
                      : 'bg-dark-surface border-border-subtle hover:border-border-strong'
                  }`}
                >
                  <div className="flex items-center justify-between gap-sm mb-xs">
                    <div className="flex items-center gap-sm">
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
                    <span
                      className={`font-label text-label-sm px-xs py-xs rounded-sm whitespace-nowrap ${
                        opt.rulePositive
                          ? 'bg-positive-container text-positive'
                          : 'bg-negative-container text-negative'
                      }`}
                    >
                      {opt.ruleText}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-text-muted pl-6">{sim.description}</p>
                  <div className="flex items-center gap-lg pl-6 mt-xs tabular-nums font-mono text-mono-sm">
                    <span className="text-text-muted">
                      Median: <span className="text-positive">{sim.median}</span>
                    </span>
                    <span className="text-text-muted">
                      Worst 5%: <span className="text-negative">{sim.worst5}</span>
                    </span>
                    <span className="text-text-muted">
                      ΔMax DD: <span className={opt.rulePositive ? 'text-text-primary' : 'text-negative'}>{opt.deltaDd}</span>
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

        <div className="px-lg py-md border-t border-border-subtle bg-dark-surface flex items-center justify-between gap-sm">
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
                Clear Vote
              </button>
            )}
          </div>
          <div className="flex items-center gap-sm">
            <button
              type="button"
              onClick={onClose}
              className="px-md py-xs rounded-sm border border-border-subtle bg-dark-surface-container text-text-muted hover:text-text-primary hover:border-border-strong font-label text-label-sm transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onSubmitVote(selected, note.trim());
                onClose();
              }}
              className="px-md py-xs rounded-sm border border-primary bg-primary text-on-primary font-label text-label-sm hover:opacity-90 transition-opacity cursor-pointer"
            >
              Record Vote: {STANCE_SIMULATIONS[selected].title}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
