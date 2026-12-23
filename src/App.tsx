/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Check1Tab } from './components/Check1Tab';
import { Check2Tab } from './components/Check2Tab';
import { Check3Tab } from './components/Check3Tab';
import { Check4Tab } from './components/Check4Tab';
import { CrisesTab } from './components/CrisesTab';
import { OverviewTab } from './components/OverviewTab';
import { TopNav } from './components/TopNav';
import { VoteModal } from './components/VoteModal';
import { DEFAULT_MEETING_DATE, StanceId, TabId } from './data/terminalData';

const VOTE_STORAGE_KEY = 'northbridge_committee_vote_v1';

interface SavedVote {
  stance: StanceId | null;
  note: string;
  meetingDate: string;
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
    const meetingDate =
      typeof parsed.meetingDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.meetingDate)
        ? parsed.meetingDate
        : DEFAULT_MEETING_DATE;
    return { stance, note, meetingDate };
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
  const [voteModalOpen, setVoteModalOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeTab]);

  const handleChangeMeetingDate = (nextDate: string) => {
    const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(nextDate) ? nextDate : DEFAULT_MEETING_DATE;
    setMeetingDate(safeDate);
    persistVoteState({ stance: votedStance, note: voteNote, meetingDate: safeDate });
  };

  const handleSubmitVote = (stance: StanceId, note: string, nextDate: string) => {
    const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(nextDate) ? nextDate : DEFAULT_MEETING_DATE;
    setVotedStance(stance);
    setSelectedStance(stance);
    setVoteNote(note);
    setMeetingDate(safeDate);
    persistVoteState({ stance, note, meetingDate: safeDate });
  };

  const handleClearVote = () => {
    setVotedStance(null);
    setVoteNote('');
    setSelectedStance('hold');
    setMeetingDate(DEFAULT_MEETING_DATE);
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
        onOpenVote={() => setVoteModalOpen(true)}
      />

      {activeTab === 'overview' && (
        <OverviewTab
          selectedStance={selectedStance}
          onSelectStance={setSelectedStance}
          onNavigateTab={setActiveTab}
          meetingDate={meetingDate}
        />
      )}
      {activeTab === 'check1' && <Check1Tab />}
      {activeTab === 'check2' && <Check2Tab />}
      {activeTab === 'check3' && <Check3Tab />}
      {activeTab === 'check4' && <Check4Tab />}
      {activeTab === 'crises' && <CrisesTab />}

      <VoteModal
        isOpen={voteModalOpen}
        onClose={() => setVoteModalOpen(false)}
        currentStance={selectedStance}
        votedStance={votedStance}
        meetingDate={meetingDate}
        onChangeMeetingDate={handleChangeMeetingDate}
        onNavigateTab={setActiveTab}
        onSubmitVote={handleSubmitVote}
        onClearVote={handleClearVote}
        savedNote={voteNote}
      />
    </div>
  );
}
