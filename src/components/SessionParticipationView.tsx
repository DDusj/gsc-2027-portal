import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Edit3,
  ExternalLink,
  MessageCircle,
  Presentation,
  Printer,
  SlidersHorizontal,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react';
import { DoctorOverride, DoctorProfile } from '../types';
import {
  GSC_SESSIONS,
  GSC_WHATSAPP_GROUP_URL,
  REMOTE_SESSIONS,
  TRANSCRIPT_REMOTE_SESSIONS,
} from '../data/gscSessions';
import { formatMemberName, getTierMeta } from '../utils/doctorHelpers';

interface SessionParticipationViewProps {
  doctors: DoctorProfile[];
  onEditDoctor: (doctor: DoctorProfile) => void;
  onSaveAttendance: (doctorId: string, patch: DoctorOverride) => Promise<void>;
}

type RoleFilter = 'all' | 'candidates' | 'instructors';

function getDoctorRsvpTotals(doctorId: string) {
  let yes = 0;
  let maybe = 0;
  let declined = 0;
  for (const s of GSC_SESSIONS) {
    if (!s.calendarRsvps) continue;
    if (s.calendarRsvps.accepted.includes(doctorId)) yes += 1;
    else if (s.calendarRsvps.tentative.includes(doctorId)) maybe += 1;
    else if (s.calendarRsvps.declined.includes(doctorId)) declined += 1;
  }
  return { yes, maybe, declined, total: yes + maybe + declined };
}

export const SessionParticipationView: React.FC<SessionParticipationViewProps> = ({
  doctors,
  onEditDoctor,
  onSaveAttendance,
}) => {
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [quickEditMode, setQuickEditMode] = useState(false);
  const [editTarget, setEditTarget] = useState<'attendance' | 'case'>('attendance');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [showNoTranscriptCols, setShowNoTranscriptCols] = useState(true);

  const visibleSessions = useMemo(() => {
    if (showNoTranscriptCols) return GSC_SESSIONS;
    return GSC_SESSIONS.filter((s) => s.kind === 'in_person' || s.hasTranscript || s.upcoming);
  }, [showNoTranscriptCols]);

  // Candidates FIRST (top), GSC Director / Instructors / Chair moved DOWN to the BOTTOM
  const { candidateRows, instructorRows } = useMemo(() => {
    const sortByAttendance = (a: DoctorProfile, b: DoctorProfile) => {
      const aCount = (a.attendedSessions || []).length;
      const bCount = (b.attendedSessions || []).length;
      if (bCount !== aCount) return bCount - aCount;
      return a.lastName.localeCompare(b.lastName);
    };

    const candidates =
      roleFilter === 'instructors'
        ? []
        : doctors.filter((d) => !d.isInstructor).sort(sortByAttendance);

    const instructors =
      roleFilter === 'candidates'
        ? []
        : doctors
            .filter((d) => d.isInstructor)
            .sort((a, b) => {
              // Put Chair last or keep Director + Instructors together cleanly
              if (a.credential === 'GSC Chair' && b.credential !== 'GSC Chair') return 1;
              if (b.credential === 'GSC Chair' && a.credential !== 'GSC Chair') return -1;
              return sortByAttendance(a, b);
            });

    return { candidateRows: candidates, instructorRows: instructors };
  }, [doctors, roleFilter]);

  const allVisibleDoctors = useMemo(
    () => [...candidateRows, ...instructorRows],
    [candidateRows, instructorRows]
  );

  const summary = useMemo(() => {
    const miniFriCount = doctors.filter((d) =>
      (d.attendedSessions || []).includes('mini_minneapolis_fri')
    ).length;
    const miniSatCount = doctors.filter((d) =>
      (d.attendedSessions || []).includes('mini_minneapolis_sat')
    ).length;

    let totalTranscriptAttendances = 0;
    for (const s of TRANSCRIPT_REMOTE_SESSIONS) {
      totalTranscriptAttendances += doctors.filter((d) =>
        (d.attendedSessions || []).includes(s.id)
      ).length;
    }
    const avgPerSession =
      TRANSCRIPT_REMOTE_SESSIONS.length > 0
        ? Math.round((totalTranscriptAttendances / TRANSCRIPT_REMOTE_SESSIONS.length) * 10) / 10
        : 0;

    const rsvpResponders = doctors.filter((d) => getDoctorRsvpTotals(d.id).total > 0).length;
    const casePresentersCount = doctors.filter(
      (d) =>
        (d.casePresentedSessions || []).some(
          (sid) => !GSC_SESSIONS.find((s) => s.id === sid)?.upcoming
        )
    ).length;

    return { miniFriCount, miniSatCount, avgPerSession, rsvpResponders, casePresentersCount };
  }, [doctors]);

  const handleToggleSession = async (doc: DoctorProfile, sessionId: string) => {
    if (!quickEditMode) return;
    setSavingId(doc.id);
    try {
      if (editTarget === 'case') {
        const set = new Set(doc.casePresentedSessions || []);
        if (set.has(sessionId)) set.delete(sessionId);
        else set.add(sessionId);
        const ordered = GSC_SESSIONS.map((s) => s.id).filter((id) => set.has(id));
        await onSaveAttendance(doc.id, { casePresentedSessions: ordered });
      } else {
        const set = new Set(doc.attendedSessions || []);
        if (set.has(sessionId)) set.delete(sessionId);
        else set.add(sessionId);
        const ordered = GSC_SESSIONS.map((s) => s.id).filter((id) => set.has(id));
        await onSaveAttendance(doc.id, { attendedSessions: ordered });
      }
    } finally {
      setSavingId(null);
    }
  };

  const renderDoctorRow = (doc: DoctorProfile, rowIdx: number) => {
    const attended = new Set(doc.attendedSessions || []);
    const casePresented = new Set(doc.casePresentedSessions || []);
    const tier = getTierMeta(doc);
    const remoteCount = REMOTE_SESSIONS.filter((s) => attended.has(s.id)).length;
    const isSaving = savingId === doc.id;
    const rsvpTotals = getDoctorRsvpTotals(doc.id);

    const pastCaseLabels = GSC_SESSIONS.filter(
      (s) => !s.upcoming && casePresented.has(s.id)
    ).map((s) => s.shortLabel);
    const upcomingCaseLabels = GSC_SESSIONS.filter(
      (s) => s.upcoming && casePresented.has(s.id)
    ).map((s) => s.shortLabel);

    return (
      <tr
        key={doc.id}
        className={`transition-colors ${
          doc.isInstructor
            ? 'bg-amber-50/35 hover:bg-amber-50/70'
            : rowIdx % 2 === 1
              ? 'bg-slate-50/45 hover:bg-slate-50'
              : 'bg-white hover:bg-slate-50/75'
        }`}
      >
        {/* Col 1: Doctor & Role */}
        <td className="sticky left-0 z-10 bg-inherit border-r border-slate-200 px-3 py-2">
          <div className="flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() => onEditDoctor(doc)}
              className="text-left group min-w-0"
            >
              <div className="text-xs font-bold text-navy-950 group-hover:text-gold-700 truncate">
                {doc.isInstructor ? '★ ' : ''}
                {formatMemberName(doc)}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: tier.pinColor }}
                />
                <span className="text-[10px] text-slate-500 truncate">
                  {doc.isInstructor ? doc.credential : doc.candidacyLevel}
                </span>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onEditDoctor(doc)}
              title="Edit doctor profile"
              className="p-1 rounded-md text-slate-400 hover:text-navy-900 hover:bg-slate-200/70 print:hidden shrink-0"
            >
              <Edit3 className="w-3 h-3" />
            </button>
          </div>
        </td>

        {/* Col 2: Calendar RSVPs (Yes / Maybe / Declined) */}
        <td className="border-r border-slate-200 px-2 py-1.5 bg-sky-50/20 whitespace-nowrap">
          {rsvpTotals.total > 0 ? (
            <div className="flex items-center justify-center gap-1 flex-wrap">
              {rsvpTotals.yes > 0 && (
                <span
                  title={`Accepted ${rsvpTotals.yes} Google Calendar invite(s)`}
                  className="px-1.5 py-0.5 rounded bg-sky-100 border border-sky-300 text-sky-900 text-[10px] font-extrabold"
                >
                  {rsvpTotals.yes} Yes
                </span>
              )}
              {rsvpTotals.maybe > 0 && (
                <span
                  title={`Tentative / Maybe on ${rsvpTotals.maybe} invite(s)`}
                  className="px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-extrabold"
                >
                  {rsvpTotals.maybe} Maybe
                </span>
              )}
              {rsvpTotals.declined > 0 && (
                <span
                  title={`Declined ${rsvpTotals.declined} invite(s)`}
                  className="px-1.5 py-0.5 rounded bg-rose-100 border border-rose-300 text-rose-800 text-[10px] font-extrabold"
                >
                  {rsvpTotals.declined} Decl
                </span>
              )}
            </div>
          ) : (
            <div className="text-center">
              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-400 text-[9.5px] font-semibold">
                No RSVP
              </span>
            </div>
          )}
        </td>

        {/* Col 3: Case Present */}
        <td className="border-r border-slate-200 px-2 py-1.5 bg-purple-50/20 whitespace-nowrap text-center">
          {pastCaseLabels.length > 0 || upcomingCaseLabels.length > 0 ? (
            <div className="flex items-center justify-center gap-1 flex-wrap">
              {pastCaseLabels.map((lbl) => (
                <span
                  key={lbl}
                  title={`Presented clinical case during Session ${lbl}`}
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-purple-600 text-white text-[9.5px] font-extrabold shadow-xs"
                >
                  <Presentation className="w-2.5 h-2.5" />
                  {lbl}
                </span>
              ))}
              {upcomingCaseLabels.map((lbl) => (
                <span
                  key={lbl}
                  title={`Scheduled to present clinical case during upcoming Session ${lbl}`}
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-indigo-100 border border-indigo-300 text-indigo-800 text-[9.5px] font-extrabold"
                >
                  Sched {lbl}
                </span>
              ))}
            </div>
          ) : (
            <span className="text-[10px] text-slate-300">—</span>
          )}
        </td>

        {/* Session Columns: Mini Fri, Mini Sat, Remote #1-#14 */}
        {visibleSessions.map((s) => {
          const present = attended.has(s.id);
          const presentedCase = casePresented.has(s.id);
          const isMini = s.kind === 'in_person';
          const rsvpAccepted = s.calendarRsvps?.accepted.includes(doc.id) ?? false;
          const rsvpTentative = s.calendarRsvps?.tentative.includes(doc.id) ?? false;
          const rsvpDeclined = s.calendarRsvps?.declined.includes(doc.id) ?? false;

          // Verified past sessions where non-attendance is shown as bold Red X
          const showAbsentRedX = !present && !s.upcoming && (isMini || s.hasTranscript);

          const rsvpLabel = rsvpAccepted
            ? 'Yes'
            : rsvpTentative
              ? 'Maybe'
              : rsvpDeclined
                ? 'Decl'
                : '';

          const statusDesc = present
            ? `Attended ✓${rsvpLabel ? ` (Calendar RSVP: ${rsvpLabel})` : ''}`
            : showAbsentRedX
              ? `Did Not Show ✕${rsvpLabel ? ` (Calendar RSVP: ${rsvpLabel})` : ''}`
              : s.upcoming
                ? rsvpLabel
                  ? `Upcoming — Calendar RSVP: ${rsvpLabel}`
                  : 'Upcoming — No Calendar RSVP yet'
                : rsvpLabel
                  ? `Video-only session (Calendar RSVP: ${rsvpLabel})`
                  : 'Video-only session (not yet logged)';

          return (
            <td
              key={s.id}
              className={`p-1 text-center border-r align-middle ${
                isMini
                  ? 'border-gold-200 bg-gold-50/25'
                  : s.upcoming
                    ? 'border-indigo-200 bg-indigo-50/25'
                    : 'border-slate-100'
              }`}
            >
              <div className="flex flex-col items-center gap-0.5">
                {s.upcoming ? (
                  <button
                    type="button"
                    disabled={!quickEditMode || isSaving}
                    onClick={() => handleToggleSession(doc, s.id)}
                    title={`${formatMemberName(doc)} · ${s.title} (${s.displayDate}) — ${statusDesc}`}
                    className={`w-full h-6.5 rounded-md flex items-center justify-center text-[9.5px] font-extrabold transition-all ${
                      rsvpAccepted
                        ? 'bg-sky-100 border border-sky-300 text-sky-900'
                        : rsvpTentative
                          ? 'bg-amber-100 border border-amber-300 text-amber-800'
                          : rsvpDeclined
                            ? 'bg-rose-100 border border-rose-300 text-rose-700'
                            : 'bg-slate-50 border border-dashed border-slate-200 text-slate-300'
                    }`}
                  >
                    {rsvpAccepted ? 'Yes' : rsvpTentative ? 'Maybe' : rsvpDeclined ? 'Decl' : '·'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!quickEditMode || isSaving}
                    onClick={() => handleToggleSession(doc, s.id)}
                    title={`${formatMemberName(doc)} · ${s.title} (${s.displayDate}) — ${statusDesc}${
                      quickEditMode ? ' · Click to toggle' : ''
                    }`}
                    className={`w-full h-6.5 rounded-md flex items-center justify-center transition-all ${
                      present
                        ? 'bg-emerald-500 text-white shadow-xs'
                        : showAbsentRedX
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'bg-slate-100/75 border border-dashed border-slate-200 text-slate-400'
                    } ${
                      quickEditMode
                        ? 'cursor-pointer hover:scale-105 hover:ring-2 hover:ring-navy-400'
                        : 'cursor-default'
                    }`}
                  >
                    {present ? (
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    ) : showAbsentRedX ? (
                      <X className="w-3.5 h-3.5" strokeWidth={3} />
                    ) : (
                      <span className="text-[10px]">·</span>
                    )}
                  </button>
                )}

                {/* Case Present & Calendar RSVP micro-pills underneath attendance box */}
                {presentedCase && (
                  <span
                    title={
                      s.upcoming
                        ? `Scheduled Case Presenter (${s.shortLabel})`
                        : `Presented Clinical Case (${s.shortLabel})`
                    }
                    className={`px-1 leading-[13px] rounded text-[8px] font-extrabold tracking-tight ${
                      s.upcoming
                        ? 'bg-indigo-600 text-white'
                        : 'bg-purple-600 text-white'
                    }`}
                  >
                    CASE
                  </span>
                )}
                {!s.upcoming && rsvpLabel && (
                  <span
                    className={`px-1 leading-[13px] rounded text-[8px] font-extrabold tracking-tight ${
                      rsvpAccepted
                        ? 'bg-sky-100 text-sky-800'
                        : rsvpTentative
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {rsvpLabel}
                  </span>
                )}
              </div>
            </td>
          );
        })}

        {/* Remote Total */}
        <td className="px-2 py-2 text-center whitespace-nowrap">
          <span
            className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[10.5px] font-extrabold ${
              remoteCount >= 6
                ? 'bg-emerald-100 text-emerald-900'
                : remoteCount >= 3
                  ? 'bg-sky-100 text-sky-900'
                  : remoteCount >= 1
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-rose-100 text-rose-700'
            }`}
          >
            {remoteCount} / {REMOTE_SESSIONS.length}
          </span>
        </td>
      </tr>
    );
  };

  const totalCols = visibleSessions.length + 4; // Doctor + Calendar RSVPs + Case Present + sessions + Remote Total

  return (
    <div className="space-y-5 pb-12">
      {/* Header Panel */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gold-50 border border-gold-200 text-gold-700 text-[11px] font-bold uppercase tracking-wider">
              <Video className="w-3.5 h-3.5" />
              GSC 2027 Participation Tracker · Calendar RSVPs, Meet Transcripts &amp; Mini-GSC
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-navy-950 mt-1.5 leading-tight">
              Remote GSC Sessions &amp; Mini-GSC Attendance
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-3xl">
              Tracking participation across <strong>Mini-GSC Friday &amp; Saturday</strong> (Nov
              13–14, 2026), all <strong>13 Remote GSC 2027 Sessions</strong> (May–Dec 2026), and
              upcoming <strong>Session #14 (Dec 17)</strong>. The second column displays each
              doctor&apos;s Google Calendar <strong>Yes / Maybe / Declined</strong> responses. All
              GSC Instructors &amp; Director attended every session and are listed at the bottom.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <a
              href={GSC_WHATSAPP_GROUP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-900 inline-flex items-center gap-1.5 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-700" />
              GSC WhatsApp Group
              <ExternalLink className="w-3 h-3 opacity-70" />
            </a>

            <button
              type="button"
              onClick={() => setQuickEditMode((v) => !v)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                quickEditMode
                  ? 'bg-navy-900 text-white border-navy-900 shadow-sm'
                  : 'bg-white text-navy-800 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {quickEditMode ? 'Quick Edit: ON' : 'Quick Edit Attendance'}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl bg-gold-500 hover:bg-gold-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / PDF
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="rounded-xl border border-gold-200 bg-gold-50/70 px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-gold-800">
                Mini-GSC Fri / Sat
              </div>
              <div className="text-[11px] text-amber-900/80">Nov 13 &amp; Nov 14, 2026</div>
            </div>
            <div className="text-right leading-tight">
              <div className="text-xs font-extrabold text-navy-950">
                Fri: {summary.miniFriCount}
                <span className="text-[10px] font-semibold text-slate-500">/{doctors.length}</span>
              </div>
              <div className="text-xs font-extrabold text-navy-950">
                Sat: {summary.miniSatCount}
                <span className="text-[10px] font-semibold text-slate-500">/{doctors.length}</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-navy-200 bg-navy-50/60 px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-navy-800">
                Remote Sessions Held
              </div>
              <div className="text-[11px] text-slate-600">
                {TRANSCRIPT_REMOTE_SESSIONS.length} w/ Meet Transcripts
              </div>
            </div>
            <span className="text-xl font-extrabold text-navy-950">{REMOTE_SESSIONS.length}</span>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-800">
                Avg Verified / Call
              </div>
              <div className="text-[11px] text-emerald-900/80">Across Sessions #6–#13</div>
            </div>
            <span className="text-xl font-extrabold text-emerald-900">
              {summary.avgPerSession}
            </span>
          </div>

          <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-sky-800">
                Calendar Responders
              </div>
              <div className="text-[11px] text-sky-900/80">Sent ≥1 Calendar RSVP</div>
            </div>
            <span className="text-xl font-extrabold text-sky-900">
              {summary.rsvpResponders}
              <span className="text-xs font-semibold text-slate-500">/{doctors.length}</span>
            </span>
          </div>
        </div>

        {/* Filter Bar & Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 print:hidden">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All Doctors (${doctors.length})` },
                {
                  id: 'candidates',
                  label: `Participants (${doctors.filter((d) => !d.isInstructor).length})`,
                },
                {
                  id: 'instructors',
                  label: `Instructors (${doctors.filter((d) => d.isInstructor).length})`,
                },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                onClick={() => setRoleFilter(pill.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  roleFilter === pill.id
                    ? 'bg-navy-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {pill.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setShowNoTranscriptCols((v) => !v)}
              className="ml-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 inline-flex items-center gap-1.5"
            >
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              {showNoTranscriptCols ? 'Showing All #1–#14' : 'Showing Verified & Upcoming (#6–#14)'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-4 rounded bg-emerald-500 inline-flex items-center justify-center text-white">
                <Check className="w-2.5 h-2.5" strokeWidth={3} />
              </span>
              Attended
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-4 rounded bg-rose-600 inline-flex items-center justify-center text-white">
                <X className="w-2.5 h-2.5" strokeWidth={3} />
              </span>
              Did Not Show
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-4 rounded bg-slate-100 border border-dashed border-slate-300" />
              Video Only (#1–#5)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="px-1.5 py-0.5 rounded bg-purple-600 text-white text-[9px] font-extrabold inline-flex items-center gap-0.5">
                <Presentation className="w-2.5 h-2.5" />
                CASE
              </span>
              Case Presented ({summary.casePresentersCount})
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="px-1.5 py-0.5 rounded bg-sky-100 border border-sky-300 text-sky-900 text-[9px] font-extrabold">
                Yes
              </span>
              <span className="px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900 text-[9px] font-extrabold">
                Maybe
              </span>
              <span className="px-1.5 py-0.5 rounded bg-rose-100 border border-rose-300 text-rose-800 text-[9px] font-extrabold">
                Decl
              </span>
              Calendar RSVP
            </span>
          </div>
        </div>
      </div>

      {quickEditMode && (
        <div className="rounded-xl bg-navy-50 border border-navy-200 px-4 py-2.5 text-xs text-navy-900 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            <strong>Quick Edit Active:</strong>
            <div className="inline-flex rounded-lg bg-white border border-navy-200 p-0.5">
              <button
                type="button"
                onClick={() => setEditTarget('attendance')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                  editTarget === 'attendance'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Toggle Attendance (✓ / ✕)
              </button>
              <button
                type="button"
                onClick={() => setEditTarget('case')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                  editTarget === 'case'
                    ? 'bg-purple-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Toggle Case Present (CASE)
              </button>
            </div>
            <span className="text-slate-600">Click any session cell — saves live to Cloudflare D1.</span>
          </div>
          <button
            onClick={() => setQuickEditMode(false)}
            className="text-xs font-bold text-navy-700 hover:underline shrink-0"
          >
            Done
          </button>
        </div>
      )}

      {/* ATTENDANCE MATRIX TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-navy-950 text-white">
                <th className="sticky left-0 z-20 bg-navy-950 border-r border-white/15 px-3 py-2.5 text-[10.5px] font-extrabold uppercase tracking-wider min-w-[195px]">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-gold-400" />
                    Doctor &amp; Role
                  </span>
                </th>
                <th
                  title="Total Google Calendar RSVPs (Yes / Maybe / Declined) across [The GSC] invites"
                  className="bg-sky-900 text-white text-center border-r border-white/15 px-2.5 py-2 text-[10px] font-extrabold uppercase tracking-wider min-w-[138px]"
                >
                  <div>Calendar RSVPs</div>
                  <div className="text-[9px] font-medium text-sky-200 normal-case mt-0.5">
                    Yes · Maybe · Declined
                  </div>
                </th>
                <th
                  title="Doctors who presented a clinical case on a GSC session (or scheduled for #14)"
                  className="bg-purple-900 text-white text-center border-r border-white/15 px-2.5 py-2 text-[10px] font-extrabold uppercase tracking-wider min-w-[100px]"
                >
                  <div>Case Present</div>
                  <div className="text-[9px] font-medium text-purple-200 normal-case mt-0.5">
                    Session #
                  </div>
                </th>
                {visibleSessions.map((s) => (
                  <th
                    key={s.id}
                    title={`${s.title} (${s.date}) — ${s.sourceNote}`}
                    className={`px-1 py-2 text-center border-r border-white/15 cursor-help ${
                      s.kind === 'in_person'
                        ? 'bg-gold-600 text-white min-w-[60px]'
                        : s.upcoming
                          ? 'bg-indigo-700 text-white min-w-[54px]'
                          : s.hasTranscript
                            ? 'bg-navy-900 text-white min-w-[48px]'
                            : 'bg-slate-700 text-slate-200 min-w-[46px]'
                    }`}
                  >
                    <div className="text-[10.5px] font-extrabold leading-tight flex items-center justify-center gap-0.5">
                      {s.kind === 'in_person' && <Sparkles className="w-2.5 h-2.5 shrink-0" />}
                      {s.shortLabel}
                    </div>
                    <div className="text-[9px] font-medium opacity-85 mt-0.5 whitespace-nowrap">
                      {s.upcoming ? `${s.displayDate} ★` : s.displayDate}
                    </div>
                  </th>
                ))}
                <th className="bg-navy-950 text-center px-2.5 py-2 text-[10px] font-extrabold uppercase tracking-wider min-w-[74px]">
                  Remote Total
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {/* Candidates / Participating Doctors at the TOP */}
              {candidateRows.map((doc, idx) => renderDoctorRow(doc, idx))}

              {/* Divider before Instructors & Director at the BOTTOM */}
              {instructorRows.length > 0 && candidateRows.length > 0 && (
                <tr className="bg-navy-900 text-gold-300">
                  <td
                    colSpan={totalCols}
                    className="px-3.5 py-1.5 text-[10.5px] font-extrabold uppercase tracking-widest"
                  >
                    ★ GSC Director, Instructors &amp; Chair (All Instructors &amp; Director Attended All Sessions)
                  </td>
                </tr>
              )}

              {/* Instructors & Director at the BOTTOM */}
              {instructorRows.map((doc, idx) => renderDoctorRow(doc, idx))}
            </tbody>

            {/* Totals Footer Rows */}
            <tfoot>
              <tr className="bg-emerald-50/80 border-t-2 border-slate-200 font-bold text-emerald-950">
                <td className="sticky left-0 z-10 bg-emerald-50 border-r border-slate-200 px-3 py-2 text-xs">
                  Attended ✓ per Session
                </td>
                <td className="border-r border-slate-200 px-2 py-2 text-center text-[10.5px] text-slate-500">
                  —
                </td>
                <td className="border-r border-slate-200 px-2 py-2 text-center text-[10.5px] text-purple-800">
                  {summary.casePresentersCount} done
                </td>
                {visibleSessions.map((s) => {
                  const count = allVisibleDoctors.filter((d) =>
                    (d.attendedSessions || []).includes(s.id)
                  ).length;
                  return (
                    <td
                      key={s.id}
                      className="px-1 py-2 text-center text-[11px] border-r border-slate-200"
                    >
                      {count > 0 ? count : '—'}
                    </td>
                  );
                })}
                <td className="px-2.5 py-2 text-center text-[11px] text-slate-500">—</td>
              </tr>
              <tr className="bg-rose-50/70 border-t border-slate-200 font-semibold text-rose-900">
                <td className="sticky left-0 z-10 bg-rose-50 border-r border-slate-200 px-3 py-1.5 text-[11px]">
                  Did Not Show ✕ (Verified Calls)
                </td>
                <td className="border-r border-slate-200 px-2 py-1.5 text-center text-[10.5px] text-slate-400">
                  —
                </td>
                <td className="border-r border-slate-200 px-2 py-1.5 text-center text-[10.5px] text-slate-400">
                  —
                </td>
                {visibleSessions.map((s) => {
                  if (s.upcoming || (!s.hasTranscript && s.kind !== 'in_person')) {
                    return (
                      <td
                        key={s.id}
                        className="px-1 py-1.5 text-center text-[11px] text-slate-400 border-r border-slate-200"
                      >
                        —
                      </td>
                    );
                  }
                  const absent = allVisibleDoctors.filter(
                    (d) => !(d.attendedSessions || []).includes(s.id)
                  ).length;
                  return (
                    <td
                      key={s.id}
                      className="px-1 py-1.5 text-center text-[11px] border-r border-slate-200"
                    >
                      {absent}
                    </td>
                  );
                })}
                <td className="px-2.5 py-1.5 text-center text-[11px] text-slate-400">—</td>
              </tr>
              <tr className="bg-sky-50/70 border-t border-slate-200 font-semibold text-sky-900">
                <td className="sticky left-0 z-10 bg-sky-50 border-r border-slate-200 px-3 py-1.5 text-[11px]">
                  Calendar RSVPs (Yes)
                </td>
                <td className="border-r border-slate-200 px-2 py-1.5 text-center text-[10.5px] text-sky-800">
                  {summary.rsvpResponders} active
                </td>
                <td className="border-r border-slate-200 px-2 py-1.5 text-center text-[10.5px] text-slate-400">
                  —
                </td>
                {visibleSessions.map((s) => {
                  const rsvpCount = s.calendarRsvps
                    ? allVisibleDoctors.filter((d) => s.calendarRsvps!.accepted.includes(d.id))
                        .length
                    : 0;
                  return (
                    <td
                      key={s.id}
                      className="px-1 py-1.5 text-center text-[11px] border-r border-slate-200"
                    >
                      {rsvpCount > 0 ? rsvpCount : '—'}
                    </td>
                  );
                })}
                <td className="px-2.5 py-1.5 text-center text-[11px] text-slate-400">—</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
          <div>
            <strong>Data Sources:</strong> Google Calendar <em>[The GSC]</em> RSVPs (#1–#14) +
            Google Drive Meet Transcripts (#6–#13 &amp; #4 chat) + Minneapolis Fall 2026 Conference
            (Fri Nov 13 &amp; Sat Nov 14).
          </div>
          <div className="text-[10.5px] text-slate-500">
            Use Quick Edit Attendance to update Fri/Sat Mini-GSC or muted attendees on any call.
          </div>
        </div>
      </div>
    </div>
  );
};
