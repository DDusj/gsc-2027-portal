import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Edit3,
  ExternalLink,
  MessageCircle,
  Printer,
  SlidersHorizontal,
  Sparkles,
  Users,
  Video,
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

export const SessionParticipationView: React.FC<SessionParticipationViewProps> = ({
  doctors,
  onEditDoctor,
  onSaveAttendance,
}) => {
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [quickEditMode, setQuickEditMode] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [showNoTranscriptCols, setShowNoTranscriptCols] = useState(true);

  const visibleSessions = useMemo(() => {
    if (showNoTranscriptCols) return GSC_SESSIONS;
    return GSC_SESSIONS.filter((s) => s.kind === 'in_person' || s.hasTranscript || s.upcoming);
  }, [showNoTranscriptCols]);

  const filteredDoctors = useMemo(() => {
    return doctors
      .filter((d) => {
        if (roleFilter === 'candidates') return !d.isInstructor;
        if (roleFilter === 'instructors') return d.isInstructor;
        return true;
      })
      .sort((a, b) => {
        if (a.isInstructor !== b.isInstructor) return a.isInstructor ? -1 : 1;
        const aCount = (a.attendedSessions || []).length;
        const bCount = (b.attendedSessions || []).length;
        if (bCount !== aCount) return bCount - aCount;
        return a.lastName.localeCompare(b.lastName);
      });
  }, [doctors, roleFilter]);

  const summary = useMemo(() => {
    const miniCount = doctors.filter((d) =>
      (d.attendedSessions || []).includes('mini_minneapolis')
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

    const activeRemoteDoctors = doctors.filter((d) =>
      REMOTE_SESSIONS.some((s) => (d.attendedSessions || []).includes(s.id))
    ).length;

    return { miniCount, avgPerSession, activeRemoteDoctors };
  }, [doctors]);

  const handleToggleSession = async (doc: DoctorProfile, sessionId: string) => {
    if (!quickEditMode) return;
    const set = new Set(doc.attendedSessions || []);
    if (set.has(sessionId)) set.delete(sessionId);
    else set.add(sessionId);
    const ordered = GSC_SESSIONS.map((s) => s.id).filter((id) => set.has(id));
    setSavingId(doc.id);
    try {
      await onSaveAttendance(doc.id, { attendedSessions: ordered });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Header Panel */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gold-50 border border-gold-200 text-gold-700 text-[11px] font-bold uppercase tracking-wider">
              <Video className="w-3.5 h-3.5" />
              GSC 2027 Participation Tracker · Meet Transcripts &amp; Minneapolis Conference
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-navy-950 mt-1.5 leading-tight">
              Remote GSC Sessions &amp; Mini-GSC Attendance
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-3xl">
              Tracking participation across all <strong>13 Remote GSC 2027 Sessions</strong>{' '}
              (May–Dec 2026), upcoming <strong>Session #14 (Dec 17)</strong>, and the{' '}
              <strong>Mini-GSC at the Minneapolis Fall Conference</strong> (Nov 12–14, 2026).
              Synced from <strong>Google Calendar ([The GSC]) RSVPs</strong>,{' '}
              <strong>Google Meet Transcripts</strong>, and conference records — use{' '}
              <strong>Quick Edit Attendance</strong> to confirm muted attendees or photo rosters.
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
          <div className="rounded-xl border border-gold-200 bg-gold-50/70 px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-gold-800">
                Mini-GSC Minneapolis
              </div>
              <div className="text-[11px] text-amber-900/80">Nov 12–14, 2026 Conf.</div>
            </div>
            <span className="text-xl font-extrabold text-navy-950">
              {summary.miniCount}
              <span className="text-xs font-semibold text-slate-500">/{doctors.length}</span>
            </span>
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
                Active Remote Doctors
              </div>
              <div className="text-[11px] text-sky-900/80">Verified in ≥1 session</div>
            </div>
            <span className="text-xl font-extrabold text-sky-900">
              {summary.activeRemoteDoctors}
              <span className="text-xs font-semibold text-slate-500">/{doctors.length}</span>
            </span>
          </div>
        </div>

        {/* Filter Bar */}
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
              {showNoTranscriptCols ? 'Showing All #1–#14' : 'Showing Transcript & Upcoming (#6–#14)'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-gold-500 inline-flex items-center justify-center text-white">
                <Check className="w-2.5 h-2.5" strokeWidth={3} />
              </span>
              Mini-GSC
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-emerald-500 inline-flex items-center justify-center text-white">
                <Check className="w-2.5 h-2.5" strokeWidth={3} />
              </span>
              Verified Attended
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="px-1 h-3.5 rounded bg-sky-100 border border-sky-300 text-sky-800 text-[8.5px] font-extrabold inline-flex items-center justify-center">
                Yes
              </span>
              Calendar RSVP
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-amber-50 border border-amber-300 text-amber-700 text-[9px] font-bold inline-flex items-center justify-center">
                ?
              </span>
              Maybe
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-rose-50 border border-rose-200 text-rose-500 text-[9px] font-bold inline-flex items-center justify-center">
                ×
              </span>
              Declined
            </span>
          </div>
        </div>
      </div>

      {quickEditMode && (
        <div className="rounded-xl bg-navy-50 border border-navy-200 px-4 py-2.5 text-xs text-navy-900 flex items-center justify-between gap-2 print:hidden">
          <span>
            <strong>Quick Edit Active:</strong> Click any session cell to mark a doctor Present ✓
            or Absent (e.g., after checking Google Photos group shots or recordings #1–#5) — saves
            live to Cloudflare D1.
          </span>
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
                <th className="sticky left-0 z-20 bg-navy-950 border-r border-white/15 px-3.5 py-2.5 text-[10.5px] font-extrabold uppercase tracking-wider min-w-[205px]">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-gold-400" />
                    Doctor &amp; Role
                  </span>
                </th>
                {visibleSessions.map((s) => (
                  <th
                    key={s.id}
                    title={`${s.title} (${s.date}) — ${s.sourceNote}`}
                    className={`px-1 py-2 text-center border-r border-white/15 cursor-help ${
                      s.kind === 'in_person'
                        ? 'bg-gold-600 text-white min-w-[74px]'
                        : s.upcoming
                          ? 'bg-indigo-700 text-white min-w-[54px]'
                          : s.hasTranscript
                            ? 'bg-navy-900 text-white min-w-[48px]'
                            : 'bg-slate-700 text-slate-200 min-w-[46px]'
                    }`}
                  >
                    <div className="text-[10.5px] font-extrabold leading-tight flex items-center justify-center gap-0.5">
                      {s.kind === 'in_person' && <Sparkles className="w-3 h-3 shrink-0" />}
                      {s.shortLabel}
                    </div>
                    <div className="text-[9px] font-medium opacity-85 mt-0.5 whitespace-nowrap">
                      {s.upcoming ? `${s.displayDate} ★` : s.displayDate}
                    </div>
                  </th>
                ))}
                <th className="bg-navy-950 text-center px-2.5 py-2 text-[10px] font-extrabold uppercase tracking-wider min-w-[78px]">
                  Remote Total
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredDoctors.map((doc, rowIdx) => {
                const attended = new Set(doc.attendedSessions || []);
                const tier = getTierMeta(doc);
                const remoteCount = REMOTE_SESSIONS.filter((s) => attended.has(s.id)).length;
                const isSaving = savingId === doc.id;

                return (
                  <tr
                    key={doc.id}
                    className={`transition-colors ${
                      rowIdx % 2 === 1
                        ? 'bg-slate-50/45 hover:bg-slate-50'
                        : 'bg-white hover:bg-slate-50/75'
                    }`}
                  >
                    <td className="sticky left-0 z-10 bg-inherit border-r border-slate-200 px-3.5 py-2">
                      <div className="flex items-center justify-between gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditDoctor(doc)}
                          className="text-left group min-w-0"
                        >
                          <div className="text-xs font-bold text-navy-950 group-hover:text-gold-700 truncate">
                            {doc.isInstructor ? '★ ' : ''}{formatMemberName(doc)}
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

                    {visibleSessions.map((s) => {
                      const present = attended.has(s.id);
                      const isMini = s.kind === 'in_person';
                      const rsvpAccepted = s.calendarRsvps?.accepted.includes(doc.id) ?? false;
                      const rsvpTentative = s.calendarRsvps?.tentative.includes(doc.id) ?? false;
                      const rsvpDeclined = s.calendarRsvps?.declined.includes(doc.id) ?? false;

                      const rsvpNote = rsvpAccepted
                        ? 'Calendar RSVP: Accepted'
                        : rsvpTentative
                          ? 'Calendar RSVP: Maybe'
                          : rsvpDeclined
                            ? 'Calendar RSVP: Declined'
                            : '';

                      const statusDesc = present
                        ? `Attended ✓${rsvpNote ? ` (${rsvpNote})` : ''}`
                        : rsvpNote
                          ? `${rsvpNote}${s.hasTranscript ? ' · not spoken in transcript' : ''}`
                          : s.upcoming
                            ? 'Upcoming — No Calendar RSVP yet'
                            : s.hasTranscript
                              ? 'Not listed in transcript'
                              : 'Video-only session (no Calendar RSVP)';

                      return (
                        <td
                          key={s.id}
                          className={`p-1 text-center border-r ${
                            isMini
                              ? 'border-gold-200 bg-gold-50/25'
                              : s.upcoming
                                ? 'border-indigo-200 bg-indigo-50/25'
                                : 'border-slate-100'
                          }`}
                        >
                          <button
                            type="button"
                            disabled={!quickEditMode || isSaving}
                            onClick={() => handleToggleSession(doc, s.id)}
                            title={`${formatMemberName(doc)} · ${s.title} (${s.displayDate}) — ${statusDesc}${
                              quickEditMode ? ' · Click to toggle' : ''
                            }`}
                            className={`w-full h-6.5 rounded-md flex items-center justify-center transition-all ${
                              present
                                ? isMini
                                  ? 'bg-gold-500 text-white shadow-xs'
                                  : 'bg-emerald-500 text-white shadow-xs'
                                : rsvpAccepted
                                  ? 'bg-sky-100 border border-sky-300 text-sky-800 font-extrabold'
                                  : rsvpTentative
                                    ? 'bg-amber-50 border border-amber-300 text-amber-700 font-bold'
                                    : rsvpDeclined
                                      ? 'bg-rose-50/80 border border-rose-200 text-rose-500 font-bold'
                                      : !s.hasTranscript
                                        ? 'bg-slate-100/70 border border-dashed border-slate-200 text-slate-300'
                                        : 'bg-slate-50 border border-slate-200/70 text-slate-300'
                            } ${
                              quickEditMode
                                ? 'cursor-pointer hover:scale-105 hover:ring-2 hover:ring-navy-400'
                                : 'cursor-default'
                            }`}
                          >
                            {present ? (
                              <Check className="w-3.5 h-3.5" strokeWidth={3} />
                            ) : rsvpAccepted ? (
                              <span className="text-[9px] tracking-tight">Yes</span>
                            ) : rsvpTentative ? (
                              <span className="text-[10px]">?</span>
                            ) : rsvpDeclined ? (
                              <span className="text-[10px]">×</span>
                            ) : (
                              <span className="text-[10px]">·</span>
                            )}
                          </button>
                        </td>
                      );
                    })}

                    <td className="px-2.5 py-2 text-center whitespace-nowrap">
                      <span
                        className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[10.5px] font-extrabold ${
                          remoteCount >= 6
                            ? 'bg-emerald-100 text-emerald-900'
                            : remoteCount >= 3
                              ? 'bg-sky-100 text-sky-900'
                              : remoteCount >= 1
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {remoteCount} / {REMOTE_SESSIONS.length}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>

            {/* Totals Footer Rows */}
            <tfoot>
              <tr className="bg-slate-100/90 border-t-2 border-slate-200 font-bold text-navy-900">
                <td className="sticky left-0 z-10 bg-slate-100 border-r border-slate-200 px-3.5 py-2 text-xs">
                  Verified Attended per Session
                </td>
                {visibleSessions.map((s) => {
                  const count = filteredDoctors.filter((d) =>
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
              <tr className="bg-sky-50/70 border-t border-slate-200 font-semibold text-sky-900">
                <td className="sticky left-0 z-10 bg-sky-50 border-r border-slate-200 px-3.5 py-1.5 text-[11px]">
                  Google Calendar RSVPs (Yes)
                </td>
                {visibleSessions.map((s) => {
                  const rsvpCount = s.calendarRsvps
                    ? filteredDoctors.filter((d) => s.calendarRsvps!.accepted.includes(d.id)).length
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
            roster.
          </div>
          <div className="text-[10.5px] text-slate-500">
            Note: Use Quick Edit Attendance to confirm muted attendees or verify #1–#5 recordings
            &amp; group photos.
          </div>
        </div>
      </div>
    </div>
  );
};
