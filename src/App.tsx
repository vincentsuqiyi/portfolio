/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { Check1Tab } from './components/Check1Tab';
import { Check2Tab } from './components/Check2Tab';
import { Check3Tab } from './components/Check3Tab';
import { Check4Tab } from './components/Check4Tab';
import { CrisesTab } from './components/CrisesTab';
import { OverviewTab } from './components/OverviewTab';
import { TopNav } from './components/TopNav';
import { VoteModal } from './components/VoteModal';
import {
  DataSplitConfig,
  DEFAULT_DATA_SPLIT,
  DEFAULT_MEETING_DATE,
  DEFAULT_POLICY_CONFIG,
  evaluatePolicyChecks,
  getTodayIso,
  isValidIsoDate,
  PolicyConfig,
  StanceId,
  TabId,
} from './data/terminalData';
import {
  clearLiveDataset,
  computeLiveAnalytics,
  fetchMarketData,
  LiveDataset,
  loadLiveDataset,
  saveLiveDataset,
} from './lib/marketData';

const VOTE_STORAGE_KEY = 'northbridge_committee_vote_v1';

interface SavedVote {
  stance: StanceId | null;
  note: string;
  meetingDate: string;
  dataSplit: DataSplitConfig;
  policy: PolicyConfig;
}

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
}

function sanitizePolicy(raw: unknown): PolicyConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_POLICY_CONFIG;
  const p = raw as Partial<PolicyConfig>;
  return {
    maxDdTolerancePp: clampNum(p.maxDdTolerancePp, 0.25, 2.5, DEFAULT_POLICY_CONFIG.maxDdTolerancePp),
    maxRhoMargin: clampNum(p.maxRhoMargin, -0.1, 0.5, DEFAULT_POLICY_CONFIG.maxRhoMargin),
    minCrisisBtcPct: clampNum(p.minCrisisBtcPct, -30, 5, DEFAULT_POLICY_CONFIG.minCrisisBtcPct),
    dmAlpha: clampNum(p.dmAlpha, 0.01, 0.2, DEFAULT_POLICY_CONFIG.dmAlpha),
  };
}

function sanitizeSplit(raw: unknown): DataSplitConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_DATA_SPLIT;
  const candidate = raw as Partial<DataSplitConfig>;
  if (
    isValidIsoDate(candidate.trainStart) &&
    isValidIsoDate(candidate.trainEnd) &&
    isValidIsoDate(candidate.testStart) &&
    isValidIsoDate(candidate.testEnd) &&
    candidate.trainStart < candidate.trainEnd &&
    candidate.testStart < candidate.testEnd
  ) {
    return {
      trainStart: candidate.trainStart,
      trainEnd: candidate.trainEnd,
      testStart: candidate.testStart,
      testEnd: candidate.testEnd,
    };
  }
  return DEFAULT_DATA_SPLIT;
}

function loadSavedVote(): SavedVote | null {
  try {
    const raw = window.localStorage.getItem(VOTE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedVote>;
    const stance =
      parsed.stance === 'sell' || parsed.stance === 'hold' || parsed.stance === 'buy'
        ? parsed.stance
        : null;
    const note = typeof parsed.note === 'string' ? parsed.note : '';
    const meetingDate = isValidIsoDate(parsed.meetingDate)
      ? parsed.meetingDate
      : DEFAULT_MEETING_DATE;
    const dataSplit = sanitizeSplit(parsed.dataSplit);
    const policy = sanitizePolicy(parsed.policy);
    return { stance, note, meetingDate, dataSplit, policy };
  } catch {
    return null;
  }
}

function persistVoteState(data: SavedVote) {
  try {
    window.localStorage.setItem(VOTE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [selectedStance, setSelectedStance] = useState<StanceId>(() => loadSavedVote()?.stance ?? 'hold');
  const [votedStance, setVotedStance] = useState<StanceId | null>(() => loadSavedVote()?.stance ?? null);
  const [voteNote, setVoteNote] = useState<string>(() => loadSavedVote()?.note ?? '');
  const [meetingDate, setMeetingDate] = useState<string>(
    () => loadSavedVote()?.meetingDate ?? DEFAULT_MEETING_DATE
  );
  const [dataSplit, setDataSplit] = useState<DataSplitConfig>(
    () => loadSavedVote()?.dataSplit ?? DEFAULT_DATA_SPLIT
  );
  const [policy, setPolicy] = useState<PolicyConfig>(
    () => loadSavedVote()?.policy ?? DEFAULT_POLICY_CONFIG
  );
  const [liveDataset, setLiveDataset] = useState<LiveDataset | null>(() => loadLiveDataset());
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [voteModalOpen, setVoteModalOpen] = useState(false);

  const liveAnalytics = useMemo(
    () => (liveDataset ? computeLiveAnalytics(liveDataset, dataSplit) : null),
    [liveDataset, dataSplit]
  );

  const liveSummary = useMemo(
    () =>
      liveAnalytics && liveDataset
        ? {
            latestDate: liveDataset.latestDate,
            train: liveAnalytics.train,
            test: liveAnalytics.test,
            all: liveAnalytics.all,
          }
        : null,
    [liveAnalytics, liveDataset]
  );

  const evaluatedChecks = useMemo(
    () => evaluatePolicyChecks(policy, liveSummary),
    [policy, liveSummary]
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeTab]);

  const handleChangeMeetingDate = (nextDate: string) => {
    const safeDate = isValidIsoDate(nextDate) ? nextDate : DEFAULT_MEETING_DATE;
    setMeetingDate(safeDate);
    persistVoteState({ stance: votedStance, note: voteNote, meetingDate: safeDate, dataSplit, policy });
  };

  const handleChangeDataSplit = (nextSplit: DataSplitConfig) => {
    const safeSplit = sanitizeSplit(nextSplit);
    setDataSplit(safeSplit);
    persistVoteState({ stance: votedStance, note: voteNote, meetingDate, dataSplit: safeSplit, policy });
  };

  const handleChangePolicy = (nextPolicy: PolicyConfig) => {
    const safePolicy = sanitizePolicy(nextPolicy);
    setPolicy(safePolicy);
    persistVoteState({ stance: votedStance, note: voteNote, meetingDate, dataSplit, policy: safePolicy });
  };

  const handleDownloadLatest = async (endIso: string = getTodayIso()) => {
    setDownloading(true);
    setDownloadError(null);
    try {
      const startIso = '2018-01-01';
      const fetched = await fetchMarketData(startIso, endIso);
      setLiveDataset(fetched);
      saveLiveDataset(fetched);
      // Automatically extend test end date to the latest downloaded trading day
      if (fetched.latestDate && dataSplit.testEnd < fetched.latestDate) {
        const nextSplit = { ...dataSplit, testEnd: fetched.latestDate };
        setDataSplit(nextSplit);
        persistVoteState({ stance: votedStance, note: voteNote, meetingDate, dataSplit: nextSplit, policy });
      }
    } catch (err) {
      setDownloadError(
        err instanceof Error
          ? err.message
          : 'Unable to download live market data. You can import a CSV instead.'
      );
    } finally {
      setDownloading(false);
    }
  };

  const handleImportCsv = (dataset: LiveDataset) => {
    setDownloadError(null);
    setLiveDataset(dataset);
    saveLiveDataset(dataset);
    if (dataset.latestDate && dataSplit.testEnd < dataset.latestDate) {
      const nextSplit = { ...dataSplit, testEnd: dataset.latestDate };
      setDataSplit(nextSplit);
      persistVoteState({ stance: votedStance, note: voteNote, meetingDate, dataSplit: nextSplit, policy });
    }
  };

  const handleClearLiveData = () => {
    setLiveDataset(null);
    setDownloadError(null);
    clearLiveDataset();
  };

  const handleSubmitVote = (stance: StanceId, note: string, nextDate: string) => {
    const safeDate = isValidIsoDate(nextDate) ? nextDate : DEFAULT_MEETING_DATE;
    setVotedStance(stance);
    setSelectedStance(stance);
    setVoteNote(note);
    setMeetingDate(safeDate);
    persistVoteState({ stance, note, meetingDate: safeDate, dataSplit, policy });
  };

  const handleClearVote = () => {
    setVotedStance(null);
    setVoteNote('');
    setSelectedStance('hold');
    setMeetingDate(DEFAULT_MEETING_DATE);
    setDataSplit(DEFAULT_DATA_SPLIT);
    setPolicy(DEFAULT_POLICY_CONFIG);
    try {
      window.localStorage.removeItem(VOTE_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-dark-surface text-text-primary">
      <TopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        votedStance={votedStance}
        meetingDate={meetingDate}
        dataSplit={dataSplit}
        onChangeDataSplit={handleChangeDataSplit}
        policy={policy}
        onChangePolicy={handleChangePolicy}
        evaluatedChecks={evaluatedChecks}
        liveSummary={liveSummary}
        liveDataset={liveDataset}
        downloading={downloading}
        downloadError={downloadError}
        onDownloadLatest={handleDownloadLatest}
        onImportCsv={handleImportCsv}
        onClearLiveData={handleClearLiveData}
        onOpenVote={() => setVoteModalOpen(true)}
      />

      {activeTab === 'overview' && (
        <OverviewTab
          selectedStance={selectedStance}
          onSelectStance={setSelectedStance}
          onNavigateTab={setActiveTab}
          meetingDate={meetingDate}
          dataSplit={dataSplit}
          policy={policy}
          evaluatedChecks={evaluatedChecks}
          liveDataset={liveDataset}
          liveAnalytics={liveAnalytics}
        />
      )}
      {activeTab === 'check1' && (
        <Check1Tab
          dataSplit={dataSplit}
          liveAnalytics={liveAnalytics}
          checkPass={evaluatedChecks.check1OverallPass}
        />
      )}
      {activeTab === 'check2' && <Check2Tab checkPass={evaluatedChecks.check2OverallPass} />}
      {activeTab === 'check3' && (
        <Check3Tab dataSplit={dataSplit} checkPass={evaluatedChecks.check3Pass} />
      )}
      {activeTab === 'check4' && <Check4Tab maxDdTolerancePp={policy.maxDdTolerancePp} />}
      {activeTab === 'crises' && <CrisesTab dataSplit={dataSplit} />}

      <footer className="mt-auto border-t border-border-subtle bg-dark-surface-container/60 px-md py-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-xs font-label text-label-sm text-text-muted">
          <div className="flex flex-wrap items-center gap-x-sm gap-y-0.5">
            <span className="font-semibold text-text-primary">CDAR 2026 Capstone</span>
            <span className="text-border-strong hidden sm:inline">|</span>
            <span>Northbridge University Endowment Case Study</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-xs">
            <span>Team:</span>
            <span className="text-text-primary">Esther Heng, Sheena Poh &amp; Vincent Su</span>
          </div>
        </div>
      </footer>

      <VoteModal
        isOpen={voteModalOpen}
        onClose={() => setVoteModalOpen(false)}
        currentStance={selectedStance}
        votedStance={votedStance}
        meetingDate={meetingDate}
        onChangeMeetingDate={handleChangeMeetingDate}
        dataSplit={dataSplit}
        onChangeDataSplit={handleChangeDataSplit}
        policy={policy}
        onChangePolicy={handleChangePolicy}
        liveDataset={liveDataset}
        liveAnalytics={liveAnalytics}
        downloading={downloading}
        downloadError={downloadError}
        onDownloadLatest={handleDownloadLatest}
        onImportCsv={handleImportCsv}
        onClearLiveData={handleClearLiveData}
        onNavigateTab={setActiveTab}
        onSubmitVote={handleSubmitVote}
        onClearVote={handleClearVote}
        savedNote={voteNote}
      />
    </div>
  );
}
