import { useState } from 'react';
import { ChevronDown, ChevronUp, Info } from 'lucide-react';
import { CHECK_EXPLAINERS, CheckExplainerItem } from '../data/terminalData';

interface CheckExplainerProps {
  checkId: CheckExplainerItem['id'];
  verdictOverride?: { passed: boolean; verdictLabel: string };
}

export function CheckExplainer({ checkId, verdictOverride }: CheckExplainerProps) {
  const [expanded, setExpanded] = useState(true);
  const info = CHECK_EXPLAINERS[checkId];
  const passed = verdictOverride ? verdictOverride.passed : info.passed;
  const verdictLabel = verdictOverride ? verdictOverride.verdictLabel : info.verdictLabel;

  return (
    <div className="bg-dark-surface-container border-b border-border-subtle px-md py-sm">
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <div className="flex items-center gap-sm min-w-0 flex-wrap">
          <Info className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          <span
            className={`font-label text-label-sm px-xs py-0.5 rounded-sm whitespace-nowrap shrink-0 ${
              passed
                ? 'bg-positive-container text-positive'
                : 'bg-negative-container text-negative'
            }`}
          >
            {verdictLabel}
          </span>
          <span className="font-label text-label-md font-semibold text-text-primary">
            {info.title}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-border-subtle bg-dark-surface text-text-muted hover:text-text-primary hover:border-border-strong font-label text-label-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>{expanded ? 'Hide guide' : 'How to read'}</span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {expanded && (
        <div className="mt-sm pt-sm border-t border-border-subtle space-y-sm">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-sm">
            <p className="font-body text-body-sm text-text-primary leading-relaxed">
              <span className="font-semibold text-text-primary">Result: </span>
              {info.summary}
            </p>
            <p className="font-body text-body-sm text-text-muted leading-relaxed">
              <span className="font-semibold text-text-primary">Pass / Fail Rule: </span>
              {info.rule}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-sm">
            {info.metrics.map((m) => (
              <div
                key={m.label}
                className="bg-dark-surface border border-border-subtle rounded-sm px-sm py-sm"
              >
                <div className="font-label text-label-sm font-semibold text-text-primary mb-0.5">
                  {m.label}
                </div>
                <p className="font-body text-body-sm text-text-muted leading-snug">{m.meaning}</p>
              </div>
            ))}
          </div>

          <p className="font-body text-body-sm text-text-muted leading-relaxed">
            {info.caveat}
          </p>
        </div>
      )}
    </div>
  );
}
