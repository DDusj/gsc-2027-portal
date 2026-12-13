import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  Printer,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import { DoctorOverride, DoctorProfile } from '../types';
import {
  ALL_CERT_STEPS,
  CERT_PHASES,
  CertPhaseDef,
  CertPhaseId,
  formatSubmissionDate,
  getActivePhaseForLevel,
  getDaysSinceSubmission,
  getDoctorCompletedSteps,
} from '../data/certificationSteps';

interface CertificationGanttProps {
  doctors: DoctorProfile[];
  onEditDoctor: (doctor: DoctorProfile) => void;
  onSaveSteps: (doctorId: string, patch: DoctorOverride) => Promise<void>;
}

type LevelFilter = 'all' | CertPhaseId;

// Ordered highest candidacy level first
const CATEGORY_ORDER: CertPhaseId[] = ['board', 'level3', 'level2', 'level1'];

export const CertificationGantt: React.FC<CertificationGanttProps> = ({
  doctors,
  onEditDoctor,
  onSaveSteps,
}) => {
  const [filter, setFilter] = useState<LevelFilter>('all');
  const [showPdfGuide, setShowPdfGuide] = useState(false);
  const [quickEditMode, setQuickEditMode] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  // Exclude Chair, Instructors, and already Board Certified doctors from candidate tables
  const candidates = useMemo(() => {
    return doctors.filter(
      (d) =>
        !d.isInstructor &&
        d.candidacyLevel !== 'Board Certified' &&
        d.candidacyLevel !== 'GSC Chair'
    );
  }, [doctors]);

  // Days remaining until Jan 15, 2027 GSC 2027 Qualification Deadline
  const daysToDeadline = useMemo(() => {
    const deadlineUtc = Date.UTC(2027, 0, 15);
    const now = new Date();
    const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.ceil((deadlineUtc - todayUtc) / (1000 * 60 * 60 * 24));
  }, []);

  const eligibilitySummary = useMemo(() => {
    const qualifiedCandidates = candidates.filter(
      (d) => d.gsc2027Requirement?.status === 'Qualified'
    );
    const inReviewCandidates = candidates.filter(
      (d) => d.gsc2027Requirement?.status === 'In Review'
    );
    const actionNeededCandidates = candidates.filter(
      (d) =>
        !d.gsc2027Requirement || d.gsc2027Requirement.status === 'Action Needed'
    );
    const instructorsPassed = doctors.filter(
      (d) => d.isInstructor && d.credential !== 'GSC Chair'
    );
    const exempted = doctors.filter(
      (d) => d.gsc2027Requirement?.status === 'Exempt'
    );
    return {
      qualifiedCandidates,
      inReviewCandidates,
      actionNeededCandidates,
      instructorsPassed,
      exempted,
    };
  }, [candidates, doctors]);

  // Group candidates by their active candidacy level (Board -> L3 -> L2 -> L1)
  const groupedSections = useMemo(() => {
    const phaseMap = new Map<CertPhaseId, CertPhaseDef>(
      CERT_PHASES.map((p) => [p.id, p])
    );

    return CATEGORY_ORDER.map((phaseId) => {
      const phase = phaseMap.get(phaseId)!;
      const members = candidates
        .filter((d) => getActivePhaseForLevel(d.candidacyLevel) === phaseId)
        .sort((a, b) => {
          const aDone = phase.steps.filter((s) => getDoctorCompletedSteps(a).has(s.id)).length;
          const bDone = phase.steps.filter((s) => getDoctorCompletedSteps(b).has(s.id)).length;
          if (bDone !== aDone) return bDone - aDone;
          // Secondary: most recent submission first
          const aDate = a.certSubmission?.lastSubmissionDate || '';
          const bDate = b.certSubmission?.lastSubmissionDate || '';
          if (bDate !== aDate) return bDate.localeCompare(aDate);
          return a.lastName.localeCompare(b.lastName);
        });
      return { phase, members };
    }).filter((g) => g.members.length > 0);
  }, [candidates]);

  const visibleSections = useMemo(() => {
    if (filter === 'all') return groupedSections;
    return groupedSections.filter((g) => g.phase.id === filter);
  }, [groupedSections, filter]);

  // Summary metrics across all active candidates
  const stats = useMemo(() => {
    let inReview = 0;
    let passedLast = 0;
    let noPassLast = 0;
    let needsReg = 0;

    for (const d of candidates) {
      const activePhaseId = getActivePhaseForLevel(d.candidacyLevel);
      if (activePhaseId !== 'done') {
        const regStepId =
          activePhaseId === 'board'
            ? 'bc_reg'
            : activePhaseId === 'level3'
              ? 'l3_reg'
              : activePhaseId === 'level2'
                ? 'l2_reg'
                : 'l1_reg';
        if (!getDoctorCompletedSteps(d).has(regStepId)) {
          needsReg += 1;
        }
      }
      const res = d.certSubmission?.lastSubmissionResult;
      if (res === 'In Review') inReview += 1;
      else if (res === 'PASS' || res === 'OK') passedLast += 1;
      else if (res === 'NO PASS') noPassLast += 1;
    }

    return { inReview, passedLast, noPassLast, needsReg };
  }, [candidates]);

  const handleToggleCell = async (doc: DoctorProfile, stepId: string) => {
    if (!quickEditMode) return;
    const currentSet = getDoctorCompletedSteps(doc);
    if (currentSet.has(stepId)) {
      currentSet.delete(stepId);
    } else {
      currentSet.add(stepId);
    }
    const ordered = ALL_CERT_STEPS.map((s) => s.id).filter((id) => currentSet.has(id));
    setSavingId(doc.id);
    try {
      await onSaveSteps(doc.id, { completedCertSteps: ordered });
    } finally {
      setSavingId(null);
    }
  };

  const renderDaysBadge = (days: number | null, isInReview: boolean) => {
    if (days === null) {
      return <span className="text-[11px] text-slate-400">—</span>;
    }
    let cls = 'bg-emerald-50 text-emerald-800 border-emerald-200';
    if (isInReview) {
      cls =
        days > 30
          ? 'bg-amber-50 text-amber-900 border-amber-300'
          : 'bg-indigo-50 text-indigo-800 border-indigo-200';
    } else if (days > 180) {
      cls = 'bg-rose-50 text-rose-800 border-rose-200';
    } else if (days > 90) {
      cls = 'bg-orange-50 text-orange-800 border-orange-200';
    } else if (days > 30) {
      cls = 'bg-amber-50 text-amber-900 border-amber-200';
    }

    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10.5px] font-bold whitespace-nowrap ${cls}`}
      >
        <Clock className="w-2.5 h-2.5 opacity-75" />
        {days} {days === 1 ? 'day' : 'days'}
      </span>
    );
  };

  const renderResultBadge = (doc: DoctorProfile) => {
    const sub = doc.certSubmission;
    if (!sub || !sub.lastSubmissionResult) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10.5px] font-semibold">
          No submission
        </span>
      );
    }

    if (sub.lastSubmissionResult === 'In Review') {
      return (
        <div className="flex flex-col items-start gap-0.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-900 border border-indigo-300 text-[10.5px] font-extrabold">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse" />
            In Review
          </span>
          {sub.lastSubmissionDetail && (
            <span className="text-[10px] text-indigo-700/90 leading-tight max-w-[180px] truncate" title={sub.lastSubmissionDetail}>
              {sub.lastSubmissionDetail}
            </span>
          )}
        </div>
      );
    }

    if (sub.lastSubmissionResult === 'PASS' || sub.lastSubmissionResult === 'OK') {
      return (
        <div className="flex flex-col items-start gap-0.5">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 text-[10.5px] font-extrabold">
            <CheckCircle2 className="w-3 h-3 text-emerald-700" />
            {sub.lastSubmissionResult}
          </span>
          {sub.lastSubmissionDetail && (
            <span className="text-[10px] text-slate-500 leading-tight max-w-[180px] truncate" title={sub.lastSubmissionDetail}>
              {sub.lastSubmissionDetail}
            </span>
          )}
        </div>
      );
    }

    return (
      <div className="flex flex-col items-start gap-0.5">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-900 border border-rose-300 text-[10.5px] font-extrabold">
          <XCircle className="w-3 h-3 text-rose-700" />
          NO PASS
        </span>
        {sub.lastSubmissionDetail && (
          <span className="text-[10px] text-slate-500 leading-tight max-w-[180px] truncate" title={sub.lastSubmissionDetail}>
            {sub.lastSubmissionDetail}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Header Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gold-50 border border-gold-200 text-gold-700 text-[11px] font-bold uppercase tracking-wider">
              <Award className="w-3.5 h-3.5" />
              NUCCA Certification Roadmap · Synced with Certification Review &amp; Review Requests
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-navy-950 mt-1.5 leading-tight">
              Candidate Certification Progress by Level
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Categorized by active candidacy level across{' '}
              <strong>{candidates.length} candidates</strong> (Instructors &amp; Board Certified
              excluded). Completed prior levels and unstarted future levels are hidden so each
              group focuses strictly on current-level registration, milestones, and latest X-ray
              submission status.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => setShowPdfGuide((v) => !v)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-navy-800 inline-flex items-center gap-1.5"
            >
              {showPdfGuide ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
              {showPdfGuide ? 'Hide Step Guide' : 'NUCCA Step Details'}
            </button>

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
              {quickEditMode ? 'Quick Step Edit: ON' : 'Quick Edit Cells'}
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

        {/* GSC 2027 Participation Requirement & Jan 15, 2027 Deadline Banner */}
        <div className="rounded-2xl border-2 border-navy-200 bg-gradient-to-r from-navy-50/80 via-white to-gold-50/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-navy-900">
                GSC 2027 Participation Requirement · Deadline: January 15, 2027
              </div>
              <p className="text-xs text-slate-700 mt-0.5">
                <strong>Candidates:</strong> Pass ≥1 candidacy level ·{' '}
                <strong>Board Candidates:</strong> Pass ≥5 sets ·{' '}
                <strong>Instructors:</strong> MCRP (all {eligibilitySummary.instructorsPassed.length} passed ✓) ·{' '}
                <strong>Dr. John Dunn:</strong> Exempted ✓ ·{' '}
                <strong>Lisa Dickholtz:</strong> GSC Chair ✓
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-extrabold whitespace-nowrap ${
                daysToDeadline > 14
                  ? 'bg-navy-900 text-gold-300'
                  : 'bg-rose-600 text-white'
              }`}
            >
              {daysToDeadline > 0
                ? `${daysToDeadline} days until Jan 15, 2027`
                : 'Deadline Reached'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 flex items-center justify-between">
              <span className="font-bold text-emerald-900">
                Qualified Candidates (Passed Level)
              </span>
              <span className="font-extrabold text-emerald-900 text-base">
                {eligibilitySummary.qualifiedCandidates.length}
              </span>
            </div>
            <div className="rounded-xl bg-indigo-50 border border-indigo-200 px-3 py-2 flex items-center justify-between">
              <span className="font-bold text-indigo-900">
                Pending In Review (Awaiting Result)
              </span>
              <span className="font-extrabold text-indigo-900 text-base">
                {eligibilitySummary.inReviewCandidates.length}
              </span>
            </div>
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 flex items-center justify-between">
              <span className="font-bold text-rose-900">
                Action Needed Before Jan 15
              </span>
              <span className="font-extrabold text-rose-900 text-base">
                {eligibilitySummary.actionNeededCandidates.length}
              </span>
            </div>
          </div>
        </div>

        {/* Live Status KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-indigo-700">
                In Review
              </div>
              <div className="text-[11px] text-indigo-900/80">Request sent, awaiting result</div>
            </div>
            <span className="text-xl font-extrabold text-indigo-900">{stats.inReview}</span>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700">
                Last Result: PASS
              </div>
              <div className="text-[11px] text-emerald-900/80">Passed latest submission</div>
            </div>
            <span className="text-xl font-extrabold text-emerald-900">{stats.passedLast}</span>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-rose-700">
                Last Result: NO PASS
              </div>
              <div className="text-[11px] text-rose-900/80">Resubmission needed</div>
            </div>
            <span className="text-xl font-extrabold text-rose-900">{stats.noPassLast}</span>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-amber-800">
                Registration Pending
              </div>
              <div className="text-[11px] text-amber-900/80">Current level unpaid/unreg.</div>
            </div>
            <span className="text-xl font-extrabold text-amber-900">{stats.needsReg}</span>
          </div>
        </div>

        {/* Collapsible Full PDF Requirements Reference */}
        {showPdfGuide && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
            {CERT_PHASES.map((phase) => (
              <div
                key={phase.id}
                className="rounded-xl border border-slate-200 bg-white overflow-hidden"
              >
                <div className={`${phase.headerBg} text-white px-3 py-2`}>
                  <div className="text-xs font-extrabold">{phase.title}</div>
                  <div className="text-[10.5px] opacity-90">{phase.subtitle}</div>
                </div>
                <ul className="p-3 space-y-1.5 text-[11px] text-slate-700">
                  {phase.steps.map((s) => (
                    <li key={s.id} className="flex items-start gap-1.5">
                      <span className="font-mono text-[10px] font-bold text-slate-400 w-10 shrink-0">
                        {s.shortLabel}
                      </span>
                      <span>{s.label}</span>
                    </li>
                  ))}
                  {phase.videoNote && (
                    <li className="pt-1.5 mt-1.5 border-t border-slate-100 text-[10.5px] font-semibold text-amber-800">
                      ★ {phase.videoNote}
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </div>
        )}

        {/* Category Filter Pills & Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 print:hidden">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filter === 'all'
                  ? 'bg-navy-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Levels ({candidates.length})
            </button>
            {groupedSections.map(({ phase, members }) => (
              <button
                key={phase.id}
                onClick={() => setFilter(phase.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                  filter === phase.id
                    ? `${phase.headerBg} text-white shadow-xs`
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{
                    backgroundColor: filter === phase.id ? '#ffffff' : phase.colorHex,
                  }}
                />
                {phase.title} ({members.length})
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-emerald-500 inline-flex items-center justify-center text-white">
                <Check className="w-2.5 h-2.5" strokeWidth={3} />
              </span>
              Completed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-amber-50 border border-dashed border-amber-400" />
              Remaining in Level
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
              In Review (Request Sent)
            </span>
          </div>
        </div>
      </div>

      {quickEditMode && (
        <div className="rounded-xl bg-navy-50 border border-navy-200 px-4 py-2.5 text-xs text-navy-900 flex items-center justify-between gap-2 print:hidden">
          <span>
            <strong>Quick Edit Active:</strong> Click any milestone cell (including Registration)
            to toggle it complete/incomplete — saves live to the portal database.
          </span>
          <button
            onClick={() => setQuickEditMode(false)}
            className="text-xs font-bold text-navy-700 hover:underline shrink-0"
          >
            Done
          </button>
        </div>
      )}

      {/* LEVEL-CATEGORIZED GANTT CHART TABLES */}
      <div className="space-y-5">
        {visibleSections.map(({ phase, members }) => {
          const completedPriorLabel =
            phase.id === 'board'
              ? 'Level 1, Level 2 & Level 3 Completed ✓'
              : phase.id === 'level3'
                ? 'Level 1 & Level 2 Completed ✓'
                : phase.id === 'level2'
                  ? 'Level 1 Completed ✓'
                  : 'Starting Certification Pathway';

          return (
            <section
              key={phase.id}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden break-inside-avoid"
            >
              {/* Category Header Banner */}
              <div
                className={`${phase.headerBg} text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2`}
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-2.5 py-0.5 rounded-md bg-white/20 text-[11px] font-extrabold tracking-wider">
                    {phase.title}
                  </span>
                  <h2 className="text-sm sm:text-base font-extrabold tracking-tight">
                    {phase.categoryTitle}
                  </h2>
                  <span className="text-xs text-white/85 hidden sm:inline">
                    · {phase.subtitle} · Reviewer: {phase.reviewer}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="px-2.5 py-0.5 rounded-full bg-white/15 font-semibold">
                    {completedPriorLabel}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-black/20 font-extrabold">
                    {members.length} {members.length === 1 ? 'Doctor' : 'Doctors'}
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="sticky left-0 z-10 bg-slate-50 border-r border-slate-200 px-3.5 py-2 text-[10.5px] font-extrabold uppercase tracking-wider text-navy-900 min-w-[195px]">
                        Candidate
                      </th>
                      {phase.steps.map((step, sIdx) => (
                        <th
                          key={step.id}
                          title={`${phase.title} — ${step.label}${step.note ? ` (${step.note})` : ''}`}
                          className={`py-2 px-1 text-center text-[10px] font-extrabold text-slate-700 min-w-[54px] cursor-help ${
                            sIdx === phase.steps.length - 1
                              ? 'border-r border-slate-300'
                              : 'border-r border-slate-200/70'
                          }`}
                        >
                          {step.shortLabel}
                        </th>
                      ))}
                      <th className="px-3 py-2 text-[10.5px] font-extrabold uppercase tracking-wider text-navy-900 whitespace-nowrap border-r border-slate-200 min-w-[115px]">
                        Last Submission
                      </th>
                      <th className="px-2.5 py-2 text-center text-[10.5px] font-extrabold uppercase tracking-wider text-navy-900 whitespace-nowrap border-r border-slate-200 min-w-[92px]">
                        Days Since
                      </th>
                      <th className="px-3 py-2 text-[10.5px] font-extrabold uppercase tracking-wider text-navy-900 min-w-[175px] border-r border-slate-200">
                        Last Result / Status
                      </th>
                      <th className="px-3 py-2 text-[10.5px] font-extrabold uppercase tracking-wider text-navy-900 min-w-[165px] border-r border-slate-200">
                        GSC 2027 Req. (Jan 15)
                      </th>
                      <th className="px-2.5 py-2 text-center text-[10.5px] font-extrabold uppercase tracking-wider text-navy-900 whitespace-nowrap min-w-[72px]">
                        In Level
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {members.map((doc, rowIdx) => {
                      const doneSet = getDoctorCompletedSteps(doc);
                      const isSaving = savingId === doc.id;
                      const doneInPhase = phase.steps.filter((s) => doneSet.has(s.id)).length;
                      const leftInPhase = phase.steps.length - doneInPhase;
                      const sub = doc.certSubmission;
                      const daysSince = getDaysSinceSubmission(sub?.lastSubmissionDate);
                      const isInReview = sub?.lastSubmissionResult === 'In Review';

                      return (
                        <tr
                          key={doc.id}
                          className={`transition-colors ${
                            rowIdx % 2 === 1
                              ? 'bg-slate-50/40 hover:bg-slate-50'
                              : 'bg-white hover:bg-slate-50/70'
                          }`}
                        >
                          {/* Sticky Doctor Name */}
                          <td className="sticky left-0 z-10 bg-inherit border-r border-slate-200 px-3.5 py-2">
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => onEditDoctor(doc)}
                                className="text-left group min-w-0"
                                title={`Edit Dr. ${doc.firstName} ${doc.lastName}`}
                              >
                                <div className="text-xs font-bold text-navy-950 group-hover:text-gold-700 truncate">
                                  Dr. {doc.firstName} {doc.lastName}
                                </div>
                                <div className="text-[10px] text-slate-500 truncate">
                                  {doc.city}, {doc.stateRegion}
                                </div>
                              </button>
                              <button
                                type="button"
                                onClick={() => onEditDoctor(doc)}
                                title="Edit certification steps & profile"
                                className="p-1 rounded-md text-slate-400 hover:text-navy-900 hover:bg-slate-200/70 print:hidden shrink-0"
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                            </div>
                          </td>

                          {/* Current Level Milestone Cells (Starts with Registration) */}
                          {phase.steps.map((step, sIdx) => {
                            const isDone = doneSet.has(step.id);
                            const isReg = step.id.endsWith('_reg');
                            const isPhaseEnd = sIdx === phase.steps.length - 1;
                            const regNote = isReg ? sub?.registrationDate : undefined;

                            return (
                              <td
                                key={step.id}
                                className={`p-1 text-center ${
                                  isPhaseEnd
                                    ? 'border-r border-slate-300'
                                    : 'border-r border-slate-100'
                                }`}
                              >
                                <button
                                  type="button"
                                  disabled={!quickEditMode || isSaving}
                                  onClick={() => handleToggleCell(doc, step.id)}
                                  title={`Dr. ${doc.firstName} ${doc.lastName} · ${phase.title}: ${step.label}${
                                    regNote ? ` (${regNote})` : ''
                                  } — ${isDone ? 'Completed ✓' : 'Incomplete'}${
                                    quickEditMode ? ' (Click to toggle)' : ''
                                  }`}
                                  className={`w-full h-7 rounded-md flex items-center justify-center transition-all ${
                                    isDone
                                      ? `${phase.barBg} text-white shadow-[inset_0_-1px_0_rgba(0,0,0,0.14)]`
                                      : isReg
                                        ? 'bg-amber-50 border border-dashed border-amber-400 text-amber-700'
                                        : `${phase.softBg} border border-dashed ${phase.softBorder}`
                                  } ${
                                    quickEditMode
                                      ? 'cursor-pointer hover:scale-105 hover:ring-2 hover:ring-navy-400'
                                      : 'cursor-default'
                                  }`}
                                >
                                  {isDone ? (
                                    <Check className="w-3.5 h-3.5" strokeWidth={3} />
                                  ) : isReg ? (
                                    <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                                  ) : null}
                                </button>
                              </td>
                            );
                          })}

                          {/* Last Submission Date */}
                          <td className="px-3 py-2 border-r border-slate-200 whitespace-nowrap">
                            <span className="text-xs font-semibold text-navy-900">
                              {formatSubmissionDate(sub?.lastSubmissionDate)}
                            </span>
                          </td>

                          {/* Days Since Last Submission */}
                          <td className="px-2.5 py-2 text-center border-r border-slate-200 whitespace-nowrap">
                            {renderDaysBadge(daysSince, isInReview)}
                          </td>

                          {/* Last Result / In Review Status */}
                          <td className="px-3 py-2 border-r border-slate-200">
                            {renderResultBadge(doc)}
                          </td>

                          {/* GSC 2027 Requirement Eligibility (Jan 15, 2027) */}
                          <td className="px-3 py-2 border-r border-slate-200">
                            {(() => {
                              const req = doc.gsc2027Requirement;
                              const st = req?.status || 'Action Needed';
                              const badgeCls =
                                st === 'Qualified' || st === 'Exempt'
                                  ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                  : st === 'In Review'
                                    ? 'bg-indigo-100 text-indigo-900 border-indigo-300'
                                    : 'bg-amber-100 text-amber-950 border-amber-300';
                              return (
                                <div className="flex flex-col items-start gap-0.5">
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-extrabold whitespace-nowrap ${badgeCls}`}
                                  >
                                    {st === 'Qualified'
                                      ? '✓ Qualified'
                                      : st === 'Exempt'
                                        ? '✓ Exempt'
                                        : st === 'In Review'
                                          ? '● In Review'
                                          : '⚠ Action Needed'}
                                  </span>
                                  {req?.summary && (
                                    <span
                                      className="text-[10px] text-slate-500 leading-tight max-w-[165px] truncate"
                                      title={`${req.summary}${req.detail ? ` — ${req.detail}` : ''}`}
                                    >
                                      {req.summary}
                                    </span>
                                  )}
                                </div>
                              );
                            })()}
                          </td>

                          {/* Remaining Steps in Current Level */}
                          <td className="px-2.5 py-2 text-center whitespace-nowrap">
                            <span
                              className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[10.5px] font-extrabold ${phase.softBg} ${phase.textColor}`}
                            >
                              {doneInPhase}/{phase.steps.length}
                            </span>
                            <div className="text-[9.5px] text-slate-400 font-medium mt-0.5">
                              {leftInPhase === 0 ? 'Ready!' : `${leftInPhase} left`}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {phase.videoNote && (
                <div className="px-4 py-1.5 bg-amber-50/60 border-t border-amber-100 text-[10.5px] font-semibold text-amber-900">
                  ★ {phase.title} Requirement: {phase.videoNote}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Footer Footnote */}
      <div className="bg-white rounded-2xl border border-slate-200/90 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
        <div>
          <strong className="text-navy-900">After Board Certification:</strong> Credentialed
          Reviewer Program · Credentialed Instructor Program
        </div>
        <div className="text-[10.5px] text-slate-500">
          Synced with NUCCA Certification Review &amp; Review Request Submission Form (Dec 2026) ·
          Days count updates automatically each day.
        </div>
      </div>
    </div>
  );
};
