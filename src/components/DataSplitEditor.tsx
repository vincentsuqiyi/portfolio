import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  RotateCcw,
  Upload,
} from 'lucide-react';
import {
  calculateTradingDays,
  DATA_TIMELINE_START,
  DataSplitConfig,
  DEFAULT_DATA_SPLIT,
  formatShortDate,
  getDataSplitPresets,
  getTodayIso,
  isDefaultDataSplit,
  validateDataSplit,
} from '../data/terminalData';
import {
  downloadMarketCsv,
  LiveDataset,
  parseUploadedCsv,
} from '../lib/marketData';

interface DataSplitEditorProps {
  value: DataSplitConfig;
  onApply: (next: DataSplitConfig) => void;
  liveDataset: LiveDataset | null;
  downloading: boolean;
  downloadError: string | null;
  onDownloadLatest: (endIso?: string) => Promise<void>;
  onImportCsv: (dataset: LiveDataset) => void;
  onClearLiveData: () => void;
  onClose?: () => void;
  compact?: boolean;
}

export function DataSplitEditor({
  value,
  onApply,
  liveDataset,
  downloading,
  downloadError,
  onDownloadLatest,
  onImportCsv,
  onClearLiveData,
  onClose,
  compact = false,
}: DataSplitEditorProps) {
  const [draft, setDraft] = useState<DataSplitConfig>(value);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [csvSuccess, setCsvSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const todayIso = getTodayIso();
  const maxDate = liveDataset && liveDataset.latestDate > todayIso ? liveDataset.latestDate : todayIso;
  const presets = getDataSplitPresets(liveDataset?.latestDate ?? todayIso);

  const check = validateDataSplit(draft);
  const trainDays = calculateTradingDays(draft.trainStart, draft.trainEnd);
  const testDays = calculateTradingDays(draft.testStart, draft.testEnd);

  const handleField = (field: keyof DataSplitConfig, nextVal: string) => {
    setDraft((prev) => ({ ...prev, [field]: nextVal }));
  };

  const applyPreset = (split: DataSplitConfig) => {
    setDraft(split);
    onApply(split);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!check.valid) return;
    onApply(draft);
    onClose?.();
  };

  const handleReset = () => {
    setDraft(DEFAULT_DATA_SPLIT);
    onApply(DEFAULT_DATA_SPLIT);
  };

  const handleCsvFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCsvError(null);
    setCsvSuccess(null);
    try {
      const text = await file.text();
      const parsed = parseUploadedCsv(text);
      onImportCsv(parsed);
      setCsvSuccess(`Imported ${parsed.count.toLocaleString()} rows through ${formatShortDate(parsed.latestDate)}.`);
    } catch (err) {
      setCsvError(err instanceof Error ? err.message : 'Unable to parse CSV file.');
    }
  };

  const activeError = csvError || downloadError;

  return (
    <form onSubmit={handleSubmit} className={compact ? 'space-y-sm' : 'space-y-md'}>
      {/* Live Data Download & CSV Tools */}
      <div className="bg-dark-surface border border-border-subtle rounded-sm p-sm space-y-xs">
        <div className="flex flex-wrap items-center justify-between gap-xs">
          <div className="min-w-0">
            <div className="font-label text-label-sm font-semibold text-text-primary flex items-center gap-xs">
              {liveDataset ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-positive shrink-0" aria-hidden="true" />
              ) : (
                <Download className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
              )}
              <span>
                {liveDataset
                  ? `Live Data Loaded (${liveDataset.count.toLocaleString()} trading days)`
                  : 'Download Market Data up to Today'}
              </span>
            </div>
            <p className="font-body text-[11px] text-text-muted tabular-nums">
              {liveDataset
                ? `${formatShortDate(liveDataset.start)} – ${formatShortDate(liveDataset.latestDate)} · ${liveDataset.source}`
                : `Pull real daily BTC-USD, GLD, ^SP500TR, ^VIX & DXY through ${formatShortDate(todayIso)}.`}
            </p>
          </div>
          {liveDataset && (
            <button
              type="button"
              onClick={onClearLiveData}
              className="font-label text-[11px] text-text-muted hover:text-negative transition-colors cursor-pointer whitespace-nowrap"
            >
              Revert to baseline
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-xs pt-0.5">
          <button
            type="button"
            disabled={downloading}
            onClick={() => {
              setCsvError(null);
              setCsvSuccess(null);
              void onDownloadLatest(todayIso);
            }}
            className="inline-flex items-center gap-xs px-sm py-1 rounded-sm border border-primary bg-primary text-on-primary font-label text-label-sm font-medium hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            {downloading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {downloading
                ? 'Downloading...'
                : liveDataset
                  ? `Refresh to ${formatShortDate(todayIso)}`
                  : `Download to ${formatShortDate(todayIso)}`}
            </span>
          </button>

          {liveDataset && (
            <button
              type="button"
              onClick={() => downloadMarketCsv(liveDataset, draft)}
              className="inline-flex items-center gap-xs px-sm py-1 rounded-sm border border-border-strong bg-dark-surface-container text-text-primary hover:bg-dark-surface-elevated font-label text-label-sm cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-positive" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-xs px-sm py-1 rounded-sm border border-border-subtle bg-dark-surface-container text-text-muted hover:text-text-primary hover:border-border-strong font-label text-label-sm cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Import CSV</span>
          </button>
        </div>

        {csvSuccess && (
          <p className="font-body text-[11px] text-positive">{csvSuccess}</p>
        )}
        {activeError && (
          <div className="flex items-start gap-xs px-xs py-1 rounded-sm bg-negative-container border border-negative/40 text-negative font-body text-[11px]">
            <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{activeError}</span>
          </div>
        )}
      </div>

      {/* Quick Presets */}
      <div>
        <div className="font-label text-label-sm text-text-muted mb-1.5">Quick Split Presets</div>
        <div className="flex flex-wrap gap-1.5">
          {presets.map((preset) => {
            const active =
              draft.trainStart === preset.split.trainStart &&
              draft.trainEnd === preset.split.trainEnd &&
              draft.testStart === preset.split.testStart &&
              draft.testEnd === preset.split.testEnd;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.split)}
                title={preset.sublabel}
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

      {/* Custom Date Inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
        <div className="bg-dark-surface border border-border-subtle rounded-sm p-sm space-y-xs">
          <div className="flex items-center justify-between gap-xs">
            <span className="font-label text-label-sm font-semibold text-text-primary">
              Training Period
            </span>
            <span className="font-mono text-[11px] text-text-muted tabular-nums">
              ~{trainDays} days
            </span>
          </div>
          <div className="grid grid-cols-2 gap-xs">
            <div>
              <label
                htmlFor={compact ? 'modal-train-start' : 'nav-train-start'}
                className="block font-label text-[10px] text-text-muted mb-0.5"
              >
                Start
              </label>
              <input
                id={compact ? 'modal-train-start' : 'nav-train-start'}
                type="date"
                value={draft.trainStart}
                min={DATA_TIMELINE_START}
                max={maxDate}
                onChange={(e) => handleField('trainStart', e.target.value)}
                className="w-full px-xs py-1 rounded-sm bg-dark-surface-container border border-border-strong font-mono text-[11px] text-text-primary focus:outline-none focus:border-primary [color-scheme:dark]"
              />
            </div>
            <div>
              <label
                htmlFor={compact ? 'modal-train-end' : 'nav-train-end'}
                className="block font-label text-[10px] text-text-muted mb-0.5"
              >
                End
              </label>
              <input
                id={compact ? 'modal-train-end' : 'nav-train-end'}
                type="date"
                value={draft.trainEnd}
                min={DATA_TIMELINE_START}
                max={maxDate}
                onChange={(e) => handleField('trainEnd', e.target.value)}
                className="w-full px-xs py-1 rounded-sm bg-dark-surface-container border border-border-strong font-mono text-[11px] text-text-primary focus:outline-none focus:border-primary [color-scheme:dark]"
              />
            </div>
          </div>
        </div>

        <div className="bg-dark-surface border border-border-subtle rounded-sm p-sm space-y-xs">
          <div className="flex items-center justify-between gap-xs">
            <span className="font-label text-label-sm font-semibold text-positive">
              Test Period (OOS)
            </span>
            <span className="font-mono text-[11px] text-text-muted tabular-nums">
              ~{testDays} days
            </span>
          </div>
          <div className="grid grid-cols-2 gap-xs">
            <div>
              <label
                htmlFor={compact ? 'modal-test-start' : 'nav-test-start'}
                className="block font-label text-[10px] text-text-muted mb-0.5"
              >
                Start
              </label>
              <input
                id={compact ? 'modal-test-start' : 'nav-test-start'}
                type="date"
                value={draft.testStart}
                min={DATA_TIMELINE_START}
                max={maxDate}
                onChange={(e) => handleField('testStart', e.target.value)}
                className="w-full px-xs py-1 rounded-sm bg-dark-surface-container border border-border-strong font-mono text-[11px] text-text-primary focus:outline-none focus:border-primary [color-scheme:dark]"
              />
            </div>
            <div>
              <label
                htmlFor={compact ? 'modal-test-end' : 'nav-test-end'}
                className="block font-label text-[10px] text-text-muted mb-0.5"
              >
                End
              </label>
              <input
                id={compact ? 'modal-test-end' : 'nav-test-end'}
                type="date"
                value={draft.testEnd}
                min={DATA_TIMELINE_START}
                max={maxDate}
                onChange={(e) => handleField('testEnd', e.target.value)}
                className="w-full px-xs py-1 rounded-sm bg-dark-surface-container border border-border-strong font-mono text-[11px] text-text-primary focus:outline-none focus:border-primary [color-scheme:dark]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Validation feedback */}
      {!check.valid && check.error && (
        <div className="flex items-start gap-xs px-sm py-xs rounded-sm bg-negative-container border border-negative/40 text-negative font-body text-body-sm">
          <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
          <span>{check.error}</span>
        </div>
      )}
      {check.valid && check.warning && (
        <div className="flex items-start gap-xs px-sm py-xs rounded-sm bg-dark-surface-elevated border border-warning/40 text-warning font-body text-body-sm">
          <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
          <span>{check.warning}</span>
        </div>
      )}

      {/* Transparency note */}
      <p className="font-body text-[11px] text-text-muted leading-snug">
        {liveDataset
          ? 'Live daily prices drive the Overview Growth of $1 chart, rolling correlations, Check 1 correlations/beta, Check 2 worst-5% crash averages, and Vote briefing text. ARIMAX and portfolio frontier panels remain baseline reference outputs.'
          : 'Click "Download" to fetch real Yahoo Finance daily prices up to today and recompute Overview, Check 1, and Vote briefing metrics dynamically.'}
      </p>

      {/* Actions */}
      <div className="flex items-center justify-between gap-sm pt-xs border-t border-border-subtle">
        <button
          type="button"
          onClick={handleReset}
          disabled={isDefaultDataSplit(draft) && isDefaultDataSplit(value)}
          className="inline-flex items-center gap-xs font-label text-label-sm text-text-muted hover:text-text-primary disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" aria-hidden="true" />
          <span>Reset Default</span>
        </button>

        <div className="flex items-center gap-xs">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-sm py-1 rounded-sm border border-border-subtle bg-dark-surface text-text-muted hover:text-text-primary font-label text-label-sm cursor-pointer"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={!check.valid}
            className="px-md py-1 rounded-sm border border-primary bg-primary text-on-primary font-label text-label-sm font-medium hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Apply Split
          </button>
        </div>
      </div>
    </form>
  );
}
