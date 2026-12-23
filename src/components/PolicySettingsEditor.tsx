import { RotateCcw } from 'lucide-react';
import {
  DEFAULT_POLICY_CONFIG,
  evaluatePolicyChecks,
  isDefaultPolicy,
  LiveStatsSummary,
  POLICY_PRESETS,
  PolicyConfig,
} from '../data/terminalData';

interface PolicySettingsEditorProps {
  value: PolicyConfig;
  onChange: (next: PolicyConfig) => void;
  liveSummary?: LiveStatsSummary | null;
  compact?: boolean;
}

export function PolicySettingsEditor({
  value,
  onChange,
  liveSummary,
  compact = false,
}: PolicySettingsEditorProps) {
  const ev = evaluatePolicyChecks(value, liveSummary);

  const update = (patch: Partial<PolicyConfig>) => {
    onChange({ ...value, ...patch });
  };

  return (
    <div className={compact ? 'space-y-sm' : 'space-y-md'}>
      {/* Presets */}
      <div>
        <div className="flex items-center justify-between gap-xs mb-1.5">
          <span className="font-label text-label-sm text-text-muted">Committee Policy Presets</span>
          <span className="font-mono text-[11px] tabular-nums text-text-primary">
            {ev.passingCount} / 4 PASS · Rec:{' '}
            <span
              className={
                ev.recommendedStance === 'buy'
                  ? 'text-positive'
                  : ev.recommendedStance === 'sell'
                    ? 'text-negative'
                    : 'text-primary'
              }
            >
              {ev.recommendedStance.toUpperCase()}
            </span>
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {POLICY_PRESETS.map((preset) => {
            const active =
              Math.abs(value.maxDdTolerancePp - preset.policy.maxDdTolerancePp) < 0.001 &&
              Math.abs(value.maxRhoMargin - preset.policy.maxRhoMargin) < 0.001 &&
              Math.abs(value.minCrisisBtcPct - preset.policy.minCrisisBtcPct) < 0.001 &&
              Math.abs(value.dmAlpha - preset.policy.dmAlpha) < 0.001;
            return (
              <button
                key={preset.id}
                type="button"
                title={preset.desc}
                onClick={() => onChange(preset.policy)}
                className={`px-sm py-1 rounded-sm border font-label text-label-sm transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-dark-surface-elevated border-primary text-text-primary'
                    : 'bg-dark-surface border-border-subtle text-text-muted hover:text-text-primary hover:border-border-strong'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Threshold Sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
        {/* Check 4: Drawdown Tolerance */}
        <div className="bg-dark-surface border border-border-subtle rounded-sm p-sm space-y-1.5">
          <div className="flex items-center justify-between gap-xs">
            <label htmlFor="policy-dd-slider" className="font-label text-label-sm font-semibold text-text-primary">
              Check 4: Drawdown Limit
            </label>
            <span
              className={`font-mono text-[11px] px-1.5 py-0.5 rounded-sm tabular-nums ${
                ev.holdWithinLimit
                  ? 'bg-positive-container text-positive'
                  : 'bg-negative-container text-negative'
              }`}
            >
              ≤ {value.maxDdTolerancePp.toFixed(2)} pp
            </span>
          </div>
          <input
            id="policy-dd-slider"
            type="range"
            min="0.25"
            max="2.50"
            step="0.05"
            value={value.maxDdTolerancePp}
            onChange={(e) => update({ maxDdTolerancePp: Number(e.target.value) })}
            className="w-full accent-[#2962FF] cursor-pointer"
          />
          <p className="font-body text-[11px] text-text-muted tabular-nums">
            4% HOLD (+0.74 pp):{' '}
            <span className={ev.holdWithinLimit ? 'text-positive' : 'text-negative'}>
              {ev.holdWithinLimit ? 'OK' : 'BREACH'}
            </span>
            {' · '}6% BUY (+1.18 pp):{' '}
            <span className={ev.buyWithinLimit ? 'text-positive' : 'text-negative'}>
              {ev.buyWithinLimit ? 'OK' : 'BREACH'}
            </span>
          </p>
        </div>

        {/* Check 1: Correlation Margin */}
        <div className="bg-dark-surface border border-border-subtle rounded-sm p-sm space-y-1.5">
          <div className="flex items-center justify-between gap-xs">
            <label htmlFor="policy-rho-slider" className="font-label text-label-sm font-semibold text-text-primary">
              Check 1: Max ρ-Gap (SPX − GLD)
            </label>
            <span
              className={`font-mono text-[11px] px-1.5 py-0.5 rounded-sm tabular-nums ${
                ev.check1OverallPass
                  ? 'bg-positive-container text-positive'
                  : 'bg-negative-container text-negative'
              }`}
            >
              ≤ {value.maxRhoMargin >= 0 ? '+' : ''}
              {value.maxRhoMargin.toFixed(2)}
            </span>
          </div>
          <input
            id="policy-rho-slider"
            type="range"
            min="-0.10"
            max="0.50"
            step="0.05"
            value={value.maxRhoMargin}
            onChange={(e) => update({ maxRhoMargin: Number(e.target.value) })}
            className="w-full accent-[#2962FF] cursor-pointer"
          />
          <p className="font-body text-[11px] text-text-muted tabular-nums">
            Pass if BTC tracks SPX no more than {value.maxRhoMargin.toFixed(2)} closer than Gold.
          </p>
        </div>

        {/* Check 2: Min Crisis BTC Return */}
        <div className="bg-dark-surface border border-border-subtle rounded-sm p-sm space-y-1.5">
          <div className="flex items-center justify-between gap-xs">
            <label htmlFor="policy-crash-slider" className="font-label text-label-sm font-semibold text-text-primary">
              Check 2: Crash Floor (BTC Avg)
            </label>
            <span
              className={`font-mono text-[11px] px-1.5 py-0.5 rounded-sm tabular-nums ${
                ev.check2OverallPass
                  ? 'bg-positive-container text-positive'
                  : 'bg-negative-container text-negative'
              }`}
            >
              ≥ {value.minCrisisBtcPct.toFixed(0)}%
            </span>
          </div>
          <input
            id="policy-crash-slider"
            type="range"
            min="-30"
            max="5"
            step="1"
            value={value.minCrisisBtcPct}
            onChange={(e) => update({ minCrisisBtcPct: Number(e.target.value) })}
            className="w-full accent-[#2962FF] cursor-pointer"
          />
          <p className="font-body text-[11px] text-text-muted tabular-nums">
            Minimum average BTC return during crash windows (default: 0%).
          </p>
        </div>

        {/* Check 3: Significance Alpha */}
        <div className="bg-dark-surface border border-border-subtle rounded-sm p-sm space-y-1.5">
          <div className="flex items-center justify-between gap-xs">
            <label htmlFor="policy-alpha-slider" className="font-label text-label-sm font-semibold text-text-primary">
              Check 3: Timing α (DM Test)
            </label>
            <span
              className={`font-mono text-[11px] px-1.5 py-0.5 rounded-sm tabular-nums ${
                ev.check3Pass
                  ? 'bg-positive-container text-positive'
                  : 'bg-negative-container text-negative'
              }`}
            >
              p &lt; {value.dmAlpha.toFixed(2)}
            </span>
          </div>
          <input
            id="policy-alpha-slider"
            type="range"
            min="0.01"
            max="0.20"
            step="0.01"
            value={value.dmAlpha}
            onChange={(e) => update({ dmAlpha: Number(e.target.value) })}
            className="w-full accent-[#2962FF] cursor-pointer"
          />
          <p className="font-body text-[11px] text-text-muted tabular-nums">
            Baseline Diebold-Mariano p = 0.024 ({ev.check3Pass ? 'significant' : 'not significant'}).
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-sm pt-xs border-t border-border-subtle">
        <span className="font-body text-[11px] text-text-muted tabular-nums">
          Max permitted sleeve: <strong className="text-text-primary">{ev.maxAllowedWeightPct}% BTC</strong>
        </span>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_POLICY_CONFIG)}
          disabled={isDefaultPolicy(value)}
          className="inline-flex items-center gap-xs font-label text-label-sm text-text-muted hover:text-text-primary disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" aria-hidden="true" />
          <span>Reset Rules</span>
        </button>
      </div>
    </div>
  );
}
