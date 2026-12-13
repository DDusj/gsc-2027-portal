export interface CalendarRsvpGroup {
  accepted: string[];
  tentative: string[];
  declined: string[];
  noResponse: string[];
}

export interface GscSessionDef {
  id: string;
  shortLabel: string;
  title: string;
  date: string; // ISO YYYY-MM-DD
  displayDate: string;
  kind: 'remote' | 'in_person';
  sourceNote: string;
  hasTranscript: boolean;
  upcoming?: boolean;
  calendarRsvps?: CalendarRsvpGroup;
}

export const GSC_SESSIONS: GscSessionDef[] = [
  {
    id: "mini_minneapolis_fri",
    shortLabel: "Mini Fri",
    title: "Mini-GSC Friday \u00b7 Minneapolis Fall Conference",
    date: "2026-11-13",
    displayDate: "Nov 13",
    kind: "in_person",
    sourceNote: "GSC Meeting & Coordinator \u2013 Friday (Nov 13, 2026 \u00b7 Minneapolis Fall Conference \u2014 editable in Quick Edit)",
    hasTranscript: true,
  },
  {
    id: "mini_minneapolis_sat",
    shortLabel: "Mini Sat",
    title: "Mini-GSC Saturday \u00b7 Minneapolis Fall Conference",
    date: "2026-11-14",
    displayDate: "Nov 14",
    kind: "in_person",
    sourceNote: "GSC Saturday Meeting & Dr. Marcy's Contact Point Follow-up (Nov 14, 2026 \u00b7 Minneapolis Fall Conference \u2014 editable in Quick Edit)",
    hasTranscript: true,
  },
  {
    id: "gsc_s01",
    shortLabel: "#1",
    title: "Remote Session #1",
    date: "2026-05-14",
    displayDate: "May 14",
    kind: "remote",
    sourceNote: "Google Calendar [The GSC] RSVPs (multi-email deduplicated) + Video recording in Drive",
    hasTranscript: false,
    calendarRsvps: {
      accepted: ["aaron-erhardt", "alan-barnes", "chris-dawson", "gabriel-tung", "jack-stockwell", "john-dunn", "patrick-lin", "stanley-dombroski", "tania-siqueira"],
      tentative: ["amninder-gill"],
      declined: ["daiki-ishiyama", "reanna-plancich"],
      noResponse: ["bill-dawson", "chad-frandsen", "charlie-ross", "drew-drummond", "hutan-ghojallu", "jim-moore", "joe-perin", "kinjal-shah", "landon-burris", "luke-mccully", "marcella-ziska", "marie-biek", "michael-russamano", "nathaniel-rossi", "takanobu-nakaseko", "tonia-rogers", "vivek-soham"],
    },
  },
  {
    id: "gsc_s02",
    shortLabel: "#2",
    title: "Remote Session #2",
    date: "2026-05-28",
    displayDate: "May 28",
    kind: "remote",
    sourceNote: "Reused Session #1 Meet room \u2014 Video recording in Drive (no calendar invite or transcript)",
    hasTranscript: false,
  },
  {
    id: "gsc_s03",
    shortLabel: "#3",
    title: "Remote Session #3",
    date: "2026-06-11",
    displayDate: "Jun 11",
    kind: "remote",
    sourceNote: "Google Calendar [The GSC] RSVPs (multi-email deduplicated) + Video recording in Drive",
    hasTranscript: false,
    calendarRsvps: {
      accepted: ["aaron-erhardt", "alan-barnes", "charlie-ross", "chris-dawson", "john-dunn", "michael-russamano", "patrick-lin", "stanley-dombroski", "vivek-soham"],
      tentative: [],
      declined: ["amninder-gill", "bill-dawson", "daiki-ishiyama", "takanobu-nakaseko"],
      noResponse: ["chad-frandsen", "drew-drummond", "gabriel-tung", "hutan-ghojallu", "jack-stockwell", "jim-moore", "joe-perin", "kevin-carlson", "kinjal-shah", "landon-burris", "luke-mccully", "marcella-ziska", "marie-biek", "nathaniel-rossi", "reanna-plancich", "tania-siqueira", "tonia-rogers"],
    },
  },
  {
    id: "gsc_s04",
    shortLabel: "#4",
    title: "Remote Session #4",
    date: "2026-06-25",
    displayDate: "Jun 25",
    kind: "remote",
    sourceNote: "Google Calendar [The GSC] RSVPs (multi-email deduplicated) + Chat log & video in Drive",
    hasTranscript: false,
    calendarRsvps: {
      accepted: ["alan-barnes", "hutan-ghojallu", "jack-stockwell", "landon-burris"],
      tentative: ["kevin-carlson"],
      declined: ["bill-dawson", "daiki-ishiyama"],
      noResponse: ["aaron-erhardt", "amninder-gill", "chad-frandsen", "charlie-ross", "chris-dawson", "drew-drummond", "gabriel-tung", "jim-moore", "joe-perin", "john-dunn", "kinjal-shah", "luke-mccully", "marcella-ziska", "marie-biek", "michael-russamano", "nathaniel-rossi", "patrick-lin", "reanna-plancich", "stanley-dombroski", "takanobu-nakaseko", "tania-siqueira", "tonia-rogers", "vivek-soham"],
    },
  },
  {
    id: "gsc_s05",
    shortLabel: "#5",
    title: "Remote Session #5",
    date: "2026-07-09",
    displayDate: "Jul 9",
    kind: "remote",
    sourceNote: "Video recording in Drive (no calendar invite or transcript)",
    hasTranscript: false,
  },
  {
    id: "gsc_s06",
    shortLabel: "#6",
    title: "Remote Session #6",
    date: "2026-07-30",
    displayDate: "Jul 30",
    kind: "remote",
    sourceNote: "Verified from Google Meet Gemini Transcript + Google Calendar RSVPs (multi-email deduplicated)",
    hasTranscript: true,
    calendarRsvps: {
      accepted: ["alan-barnes", "daiki-ishiyama", "jack-stockwell", "michael-russamano", "patrick-lin", "stanley-dombroski", "tania-siqueira"],
      tentative: ["amninder-gill"],
      declined: ["takanobu-nakaseko"],
      noResponse: ["aaron-erhardt", "bill-dawson", "chad-frandsen", "charlie-ross", "chris-dawson", "drew-drummond", "gabriel-tung", "hutan-ghojallu", "jim-moore", "joe-perin", "john-dunn", "kevin-carlson", "kinjal-shah", "landon-burris", "luke-mccully", "marcella-ziska", "marie-biek", "nathaniel-rossi", "reanna-plancich", "tonia-rogers", "vivek-soham"],
    },
  },
  {
    id: "gsc_s07",
    shortLabel: "#7",
    title: "Remote Session #7",
    date: "2026-08-20",
    displayDate: "Aug 20",
    kind: "remote",
    sourceNote: "Verified from Google Meet Gemini Transcript + Google Calendar RSVPs (multi-email deduplicated)",
    hasTranscript: true,
    calendarRsvps: {
      accepted: [],
      tentative: ["daiki-ishiyama", "hutan-ghojallu"],
      declined: ["amninder-gill", "chris-dawson"],
      noResponse: ["aaron-erhardt", "alan-barnes", "bill-dawson", "chad-frandsen", "charlie-ross", "drew-drummond", "gabriel-tung", "jack-stockwell", "jim-moore", "joe-perin", "john-dunn", "kevin-carlson", "kinjal-shah", "landon-burris", "luke-mccully", "marcella-ziska", "marie-biek", "michael-russamano", "nathaniel-rossi", "patrick-lin", "reanna-plancich", "stanley-dombroski", "takanobu-nakaseko", "tania-siqueira", "tonia-rogers", "vivek-soham"],
    },
  },
  {
    id: "gsc_s08",
    shortLabel: "#8",
    title: "Remote Session #8",
    date: "2026-09-10",
    displayDate: "Sep 10",
    kind: "remote",
    sourceNote: "Verified from Google Meet Gemini Transcript + Google Calendar RSVPs (multi-email deduplicated)",
    hasTranscript: true,
    calendarRsvps: {
      accepted: ["aaron-erhardt", "alan-barnes", "kevin-carlson", "tania-siqueira"],
      tentative: [],
      declined: ["amninder-gill", "daiki-ishiyama", "takanobu-nakaseko"],
      noResponse: ["bill-dawson", "chad-frandsen", "charlie-ross", "chris-dawson", "drew-drummond", "gabriel-tung", "hutan-ghojallu", "jack-stockwell", "jim-moore", "joe-perin", "john-dunn", "kinjal-shah", "landon-burris", "luke-mccully", "marcella-ziska", "marie-biek", "michael-russamano", "nathaniel-rossi", "patrick-lin", "reanna-plancich", "stanley-dombroski", "tonia-rogers", "vivek-soham"],
    },
  },
  {
    id: "gsc_s09",
    shortLabel: "#9",
    title: "Remote Session #9",
    date: "2026-09-24",
    displayDate: "Sep 24",
    kind: "remote",
    sourceNote: "Verified from Google Meet Gemini Transcript + Google Calendar RSVPs (multi-email deduplicated)",
    hasTranscript: true,
    calendarRsvps: {
      accepted: ["aaron-erhardt", "alan-barnes", "charlie-ross", "daiki-ishiyama", "hutan-ghojallu", "john-dunn", "michael-russamano", "takanobu-nakaseko"],
      tentative: ["bill-dawson"],
      declined: ["amninder-gill"],
      noResponse: ["chad-frandsen", "chris-dawson", "drew-drummond", "gabriel-tung", "jack-stockwell", "jim-moore", "joe-perin", "kevin-carlson", "kinjal-shah", "landon-burris", "luke-mccully", "marcella-ziska", "marie-biek", "nathaniel-rossi", "patrick-lin", "reanna-plancich", "stanley-dombroski", "tania-siqueira", "tonia-rogers", "vivek-soham"],
    },
  },
  {
    id: "gsc_s10",
    shortLabel: "#10",
    title: "Remote Session #10",
    date: "2026-10-08",
    displayDate: "Oct 8",
    kind: "remote",
    sourceNote: "Verified from Google Meet Gemini Transcript + Google Calendar RSVPs (multi-email deduplicated)",
    hasTranscript: true,
    calendarRsvps: {
      accepted: ["aaron-erhardt", "alan-barnes", "charlie-ross", "daiki-ishiyama", "stanley-dombroski"],
      tentative: ["luke-mccully"],
      declined: ["amninder-gill", "john-dunn", "takanobu-nakaseko"],
      noResponse: ["bill-dawson", "chad-frandsen", "chris-dawson", "drew-drummond", "gabriel-tung", "hutan-ghojallu", "jack-stockwell", "jim-moore", "joe-perin", "kevin-carlson", "kinjal-shah", "landon-burris", "marcella-ziska", "marie-biek", "michael-russamano", "nathaniel-rossi", "patrick-lin", "reanna-plancich", "tania-siqueira", "tonia-rogers", "vivek-soham"],
    },
  },
  {
    id: "gsc_s11",
    shortLabel: "#11",
    title: "Remote Session #11",
    date: "2026-10-29",
    displayDate: "Oct 29",
    kind: "remote",
    sourceNote: "Verified from Google Meet Transcript + Chat + Google Calendar RSVPs (multi-email deduplicated)",
    hasTranscript: true,
    calendarRsvps: {
      accepted: ["alan-barnes", "daiki-ishiyama", "jack-stockwell", "stanley-dombroski"],
      tentative: [],
      declined: ["takanobu-nakaseko"],
      noResponse: ["aaron-erhardt", "amninder-gill", "bill-dawson", "chad-frandsen", "charlie-ross", "chris-dawson", "drew-drummond", "gabriel-tung", "hutan-ghojallu", "jim-moore", "joe-perin", "john-dunn", "kevin-carlson", "kinjal-shah", "landon-burris", "luke-mccully", "marcella-ziska", "marie-biek", "michael-russamano", "nathaniel-rossi", "patrick-lin", "reanna-plancich", "tania-siqueira", "tonia-rogers", "vivek-soham"],
    },
  },
  {
    id: "gsc_s12",
    shortLabel: "#12",
    title: "Remote Session #12 (Conference Debrief)",
    date: "2026-11-19",
    displayDate: "Nov 19",
    kind: "remote",
    sourceNote: "Verified from Google Meet Gemini Transcript + Google Calendar RSVPs (multi-email deduplicated)",
    hasTranscript: true,
    calendarRsvps: {
      accepted: ["alan-barnes", "daiki-ishiyama", "jack-stockwell", "patrick-lin", "reanna-plancich", "stanley-dombroski", "tania-siqueira"],
      tentative: [],
      declined: ["bill-dawson", "chris-dawson"],
      noResponse: ["aaron-erhardt", "amninder-gill", "chad-frandsen", "charlie-ross", "drew-drummond", "gabriel-tung", "hutan-ghojallu", "jim-moore", "joe-perin", "john-dunn", "kevin-carlson", "kinjal-shah", "landon-burris", "luke-mccully", "marcella-ziska", "marie-biek", "michael-russamano", "miguel-flores", "nathaniel-rossi", "takanobu-nakaseko", "tonia-rogers", "vivek-soham"],
    },
  },
  {
    id: "gsc_s13",
    shortLabel: "#13",
    title: "Remote Session #13",
    date: "2026-12-03",
    displayDate: "Dec 3",
    kind: "remote",
    sourceNote: "Verified from Google Meet Gemini Transcript + Google Calendar RSVPs (multi-email deduplicated)",
    hasTranscript: true,
    calendarRsvps: {
      accepted: ["aaron-erhardt", "charlie-ross", "daiki-ishiyama", "jack-stockwell", "john-dunn", "reanna-plancich", "stanley-dombroski", "takanobu-nakaseko", "tania-siqueira"],
      tentative: [],
      declined: ["alan-barnes"],
      noResponse: ["amninder-gill", "bill-dawson", "chad-frandsen", "chris-dawson", "drew-drummond", "gabriel-tung", "hutan-ghojallu", "jim-moore", "joe-perin", "kevin-carlson", "kinjal-shah", "landon-burris", "luke-mccully", "marcella-ziska", "marie-biek", "michael-russamano", "miguel-flores", "nathaniel-rossi", "patrick-lin", "tonia-rogers", "vivek-soham"],
    },
  },
  {
    id: "gsc_s14",
    shortLabel: "#14",
    title: "Remote Session #14 (Upcoming \u00b7 9 PM CT)",
    date: "2026-12-17",
    displayDate: "Dec 17",
    kind: "remote",
    sourceNote: "Upcoming Session \u2014 Live RSVPs pulled from Google Calendar [The GSC] (multi-email deduplicated)",
    hasTranscript: false,
    upcoming: true,
    calendarRsvps: {
      accepted: ["aaron-erhardt", "alan-barnes", "charlie-ross", "daiki-ishiyama", "michael-russamano", "takanobu-nakaseko"],
      tentative: [],
      declined: ["chris-dawson"],
      noResponse: ["amninder-gill", "bill-dawson", "chad-frandsen", "drew-drummond", "gabriel-tung", "hutan-ghojallu", "jack-stockwell", "jim-moore", "joe-perin", "john-dunn", "kevin-carlson", "kinjal-shah", "landon-burris", "luke-mccully", "marcella-ziska", "marie-biek", "miguel-flores", "nathaniel-rossi", "patrick-lin", "reanna-plancich", "stanley-dombroski", "tania-siqueira", "tonia-rogers", "vivek-soham"],
    },
  },
];

export const GSC_WHATSAPP_GROUP_URL =
  'https://chat.whatsapp.com/Dvv3c3qtQUDKk0V0oIZrB0?mode=gi_t';

export const REMOTE_SESSIONS = GSC_SESSIONS.filter((s) => s.kind === 'remote' && !s.upcoming);
export const TRANSCRIPT_REMOTE_SESSIONS = REMOTE_SESSIONS.filter((s) => s.hasTranscript);
