export interface GscSessionDef {
  id: string;
  shortLabel: string;
  title: string;
  date: string; // ISO YYYY-MM-DD
  displayDate: string;
  kind: 'remote' | 'in_person';
  sourceNote: string;
  hasTranscript: boolean;
}

export const GSC_SESSIONS: GscSessionDef[] = [
  {
    id: 'mini_minneapolis',
    shortLabel: 'Mini GSC',
    title: 'Mini-GSC · Minneapolis Fall Conference',
    date: '2026-11-14',
    displayDate: 'Nov 12–14',
    kind: 'in_person',
    sourceNote: 'NUCCA Fall 2026 Minneapolis Conference (Instructors & Practical Exam roster — editable for Mini-GSC photo verification)',
    hasTranscript: true,
  },
  {
    id: 'gsc_s01',
    shortLabel: '#1',
    title: 'Remote Session #1',
    date: '2026-05-14',
    displayDate: 'May 14',
    kind: 'remote',
    sourceNote: 'Video recording in Drive (no transcript — add via photo/calendar)',
    hasTranscript: false,
  },
  {
    id: 'gsc_s02',
    shortLabel: '#2',
    title: 'Remote Session #2',
    date: '2026-05-28',
    displayDate: 'May 28',
    kind: 'remote',
    sourceNote: 'Video recording in Drive (no transcript — add via photo/calendar)',
    hasTranscript: false,
  },
  {
    id: 'gsc_s03',
    shortLabel: '#3',
    title: 'Remote Session #3',
    date: '2026-06-11',
    displayDate: 'Jun 11',
    kind: 'remote',
    sourceNote: 'Video recording in Drive (no transcript — add via photo/calendar)',
    hasTranscript: false,
  },
  {
    id: 'gsc_s04',
    shortLabel: '#4',
    title: 'Remote Session #4',
    date: '2026-06-25',
    displayDate: 'Jun 25',
    kind: 'remote',
    sourceNote: 'Chat log + video in Drive (partial — add muted attendees via photo)',
    hasTranscript: false,
  },
  {
    id: 'gsc_s05',
    shortLabel: '#5',
    title: 'Remote Session #5',
    date: '2026-07-09',
    displayDate: 'Jul 9',
    kind: 'remote',
    sourceNote: 'Video recording in Drive (no transcript — add via photo/calendar)',
    hasTranscript: false,
  },
  {
    id: 'gsc_s06',
    shortLabel: '#6',
    title: 'Remote Session #6',
    date: '2026-07-30',
    displayDate: 'Jul 30',
    kind: 'remote',
    sourceNote: 'Verified from Google Meet Gemini Transcript in Drive',
    hasTranscript: true,
  },
  {
    id: 'gsc_s07',
    shortLabel: '#7',
    title: 'Remote Session #7',
    date: '2026-08-20',
    displayDate: 'Aug 20',
    kind: 'remote',
    sourceNote: 'Verified from Google Meet Gemini Transcript in Drive',
    hasTranscript: true,
  },
  {
    id: 'gsc_s08',
    shortLabel: '#8',
    title: 'Remote Session #8',
    date: '2026-09-10',
    displayDate: 'Sep 10',
    kind: 'remote',
    sourceNote: 'Verified from Google Meet Gemini Transcript in Drive',
    hasTranscript: true,
  },
  {
    id: 'gsc_s09',
    shortLabel: '#9',
    title: 'Remote Session #9',
    date: '2026-09-24',
    displayDate: 'Sep 24',
    kind: 'remote',
    sourceNote: 'Verified from Google Meet Gemini Transcript in Drive',
    hasTranscript: true,
  },
  {
    id: 'gsc_s10',
    shortLabel: '#10',
    title: 'Remote Session #10',
    date: '2026-10-08',
    displayDate: 'Oct 8',
    kind: 'remote',
    sourceNote: 'Verified from Google Meet Gemini Transcript in Drive',
    hasTranscript: true,
  },
  {
    id: 'gsc_s11',
    shortLabel: '#11',
    title: 'Remote Session #11',
    date: '2026-10-29',
    displayDate: 'Oct 29',
    kind: 'remote',
    sourceNote: 'Verified from Google Meet Transcript + Chat in Drive',
    hasTranscript: true,
  },
  {
    id: 'gsc_s12',
    shortLabel: '#12',
    title: 'Remote Session #12 (Conference Debrief)',
    date: '2026-11-19',
    displayDate: 'Nov 19',
    kind: 'remote',
    sourceNote: 'Verified from Google Meet Gemini Transcript in Drive',
    hasTranscript: true,
  },
  {
    id: 'gsc_s13',
    shortLabel: '#13',
    title: 'Remote Session #13',
    date: '2026-12-03',
    displayDate: 'Dec 3',
    kind: 'remote',
    sourceNote: 'Verified from Google Meet Gemini Transcript in Drive',
    hasTranscript: true,
  },
];

export const GSC_WHATSAPP_GROUP_URL =
  'https://chat.whatsapp.com/Dvv3c3qtQUDKk0V0oIZrB0?mode=gi_t';

export const REMOTE_SESSIONS = GSC_SESSIONS.filter((s) => s.kind === 'remote');
export const TRANSCRIPT_REMOTE_SESSIONS = REMOTE_SESSIONS.filter((s) => s.hasTranscript);
