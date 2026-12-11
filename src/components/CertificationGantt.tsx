import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  Printer,
  SlidersHorizontal,
} from 'lucide-react';
import { DoctorOverride, DoctorProfile } from '../types';
import {
  ALL_CERT_STEPS,
  CERT_PHASES,
  PHASE_INDEX,
  getDoctorCompletedSteps,
  getStartingPhaseIndex,
} from '../data/certificationSteps';
import { CANDIDACY_RANK, getTierMeta } from '../utils/doctorHelpers';

interface CertificationGanttProps {
  doctors: DoctorProfile[];
  onEditDoctor: (doctor: DoctorProfile) => void;
  onSaveSteps: (doctorId: string, patch: DoctorOverride) => Promise<void>;
}

type LevelFilter = 'all' | 'board_cand' | 'level3' | 'level2' | 'level1';

export const CertificationGantt: React.FC<CertificationGanttProps> = ({
  doctors,
  onEditDoctor,
  onSaveSteps,
}) => {
  const [filter, setFilter] = useState<LevelFilter>('all');
  const [showPdfGuide, setShowPdfGuide] = useState(false);
  const [quickEditMode, setQuickEditMode] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  // Exclude instructors and already Board Certified doctors; sort closest-to-Board first
  const candidates = useMemo(() => {
    const active = doctors.filter(
      (d) => !d.isInstructor && d.candidacyLevel !== 'Board Certified'
    );
    return active.sort((a, b) => {
      const rankDiff = CANDIDACY_RANK[a.candidacyLevel] - CANDIDACY_RANK[b.candidacyLevel];
      if (rankDiff !== 0) return rankDiff;
      // Within same level, put doctors with more completed steps in their current level first
      const aDone = getDoctorCompletedSteps(a).size;
      const bDone = getDoctorCompletedSteps(b).size;
      if (bDone !== aDone) return bDone - aDone;
      return a.lastName.localeCompare(b.lastName);
    });
  }, [doctors]);

  const filteredCandidates = useMemo(() => {
    return candidates.filter((d) => {
      if (filter === 'all') return true;
      if (filter === 'board_cand') return d.candidacyLevel === 'Board Cert Candidacy';
      if (filter === 'level3') return d.candidacyLevel === 'Level 3 Candidacy';
      if (filter === 'level2') return d.candidacyLevel === 'Level 2 Candidacy';
      return (
        d.candidacyLevel === 'Level 1 Candidacy' || d.candidacyLevel === 'Working on Level 1'
      );
    });
  }, [candidates, filter]);

  const counts = useMemo(() => {
    const bc = candidates.filter((d) => d.candidacyLevel === 'Board Cert Candidacy').length;
    const l3 = candidates.filter((d) => d.candidacyLevel === 'Level 3 Candidacy').length;
    const l2 = candidates.filter((d) => d.candidacyLevel === 'Level 2 Candidacy').length;
    const l1 = candidates.filter(
      (d) => d.candidacyLevel === 'Level 1 Candidacy' || d.candidacyLevel === 'Working on Level 1'
    ).length;
    return { bc, l3, l2, l1 };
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

  return (
    <div className="space-y-5 pb-12">
      {/* Header Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gold-50 border border-gold-200 text-gold-700 text-[11px] font-bold uppercase tracking-wider">
              <Award className="w-3.5 h-3.5" />
              NUCCA Certification Roadmap · Synced with Certification Review (Dec 2026)
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-navy-950 mt-1.5 leading-tight">
              Candidate Certification Progress Gantt Chart
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Showing all <strong>{candidates.length} active certification candidates</strong>{' '}
              (Instructors &amp; Board Certified doctors excluded) — each row starts from their
              current candidacy level through NUCCA Board Certification.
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
              {showPdfGuide ? 'Hide Step Legend' : 'NUCCA Step Details'}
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

        {/* Simple 4-Stage Summary Strip matching PDF Colors */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {CERT_PHASES.map((phase) => (
            <div
              key={phase.id}
              className={`rounded-xl border p-3 ${phase.softBg} ${phase.softBorder} flex items-center justify-between gap-2`}
            >
              <div>
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: phase.colorHex }}
                  />
                  <span className={`text-xs font-extrabold ${phase.textColor}`}>
                    {phase.title}
                  </span>
                </div>
                <p className="text-[11px] text-slate-700 font-medium mt-0.5 leading-snug">
                  {phase.subtitle}
                </p>
                <p className="text-[10px] text-slate-500">Review: {phase.reviewer}</p>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-white/80 text-[10.5px] font-bold text-navy-800 shrink-0">
                {phase.steps.length} steps
              </span>
            </div>
          ))}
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

        {/* Filter & Legend Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 print:hidden">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All Candidates (${candidates.length})` },
                { id: 'board_cand', label: `Board Candidate (${counts.bc})` },
                { id: 'level3', label: `Level 3 (${counts.l3})` },
                { id: 'level2', label: `Level 2 (${counts.l2})` },
                { id: 'level1', label: `Level 1 (${counts.l1})` },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                onClick={() => setFilter(pill.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  filter === pill.id
                    ? 'bg-navy-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-orange-500 inline-flex items-center justify-center text-white">
                <Check className="w-2.5 h-2.5" strokeWidth={3} />
              </span>
              Passed (Current Level)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-orange-50 border border-dashed border-orange-400" />
              Remaining in Current Level
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-slate-100 border border-slate-200" />
              Future Level to Board Cert
            </span>
          </div>
        </div>
      </div>

      {quickEditMode && (
        <div className="rounded-xl bg-navy-50 border border-navy-200 px-4 py-2.5 text-xs text-navy-900 flex items-center justify-between gap-2 print:hidden">
          <span>
            <strong>Quick Edit Active:</strong> Click any milestone cell starting from a
            doctor&apos;s current level to toggle it complete/incomplete — saves live to the portal
            database.
          </span>
          <button
            onClick={() => setQuickEditMode(false)}
            className="text-xs font-bold text-navy-700 hover:underline shrink-0"
          >
            Done
          </button>
        </div>
      )}

      {/* ONE-PAGE WATERFALL GANTT CHART TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              {/* Row 1: 4 Color-Coded Phase Group Headers */}
              <tr>
                <th
                  rowSpan={2}
                  className="sticky left-0 z-20 bg-white border-b border-r border-slate-200 px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-navy-900 min-w-[215px]"
                >
                  Candidate &amp; Current Level
                </th>
                {CERT_PHASES.map((phase) => (
                  <th
                    key={phase.id}
                    colSpan={phase.steps.length}
                    className={`${phase.headerBg} text-white text-center px-1.5 py-1.5 text-[10.5px] font-extrabold tracking-wide border-r border-white/25`}
                  >
                    {phase.title}
                  </th>
                ))}
                <th
                  rowSpan={2}
                  className="bg-navy-950 text-white text-center px-2.5 py-2 text-[10.5px] font-extrabold uppercase tracking-wider min-w-[84px]"
                >
                  To Board
                </th>
              </tr>

              {/* Row 2: Individual Simple Milestone Sub-Headers */}
              <tr className="bg-slate-50 border-b border-slate-200">
                {CERT_PHASES.flatMap((phase) =>
                  phase.steps.map((step, idx) => (
                    <th
                      key={step.id}
                      title={`${phase.title} — ${step.label}${step.note ? ` (${step.note})` : ''}`}
                      className={`py-1.5 px-0.5 text-center text-[9.5px] font-bold text-slate-600 min-w-[35px] max-w-[44px] cursor-help ${
                        idx === phase.steps.length - 1
                          ? 'border-r border-slate-300'
                          : 'border-r border-slate-100'
                      }`}
                    >
                      {step.shortLabel}
                    </th>
                  ))
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredCandidates.map((doc, rowIdx) => {
                const doneSet = getDoctorCompletedSteps(doc);
                const startPhaseIdx = getStartingPhaseIndex(doc.candidacyLevel);
                const tier = getTierMeta(doc);
                const isSaving = savingId === doc.id;

                // Remaining steps from current level through Board Certification
                const stepsFromCurrent = ALL_CERT_STEPS.filter(
                  (s) => PHASE_INDEX[s.phase] >= startPhaseIdx
                );
                const remainingCount = stepsFromCurrent.filter((s) => !doneSet.has(s.id)).length;

                return (
                  <tr
                    key={doc.id}
                    className={`transition-colors ${
                      rowIdx % 2 === 1
                        ? 'bg-slate-50/35 hover:bg-slate-50'
                        : 'bg-white hover:bg-slate-50/70'
                    }`}
                  >
                    {/* Sticky Candidate Name & Current Level */}
                    <td className="sticky left-0 z-10 bg-inherit border-r border-slate-200 px-3 py-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onEditDoctor(doc)}
                          className="text-left group min-w-0"
                          title={`Click to edit Dr. ${doc.firstName} ${doc.lastName}'s profile & steps`}
                        >
                          <div className="text-xs font-bold text-navy-950 group-hover:text-gold-700 truncate">
                            Dr. {doc.firstName} {doc.lastName}
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: tier.pinColor }}
                            />
                            <span className="text-[10px] font-semibold text-slate-600 truncate">
                              {doc.candidacyLevel}
                            </span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => onEditDoctor(doc)}
                          title="Update certification steps"
                          className="p-1 rounded-md text-slate-400 hover:text-navy-900 hover:bg-slate-200/70 print:hidden shrink-0"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                      </div>
                    </td>

                    {/* 19 Milestone Gantt Cells — Visible Starting From Current Candidacy Level */}
                    {CERT_PHASES.flatMap((phase) => {
                      const phaseIdx = PHASE_INDEX[phase.id];
                      const isPriorPhase = phaseIdx < startPhaseIdx;
                      const isCurrentPhase = phaseIdx === startPhaseIdx;

                      return phase.steps.map((step, sIdx) => {
                        const isDone = doneSet.has(step.id);
                        const isPhaseEnd = sIdx === phase.steps.length - 1;

                        // Prior already-completed levels stay clean/empty so the chart starts visibly at the doctor's current level
                        if (isPriorPhase) {
                          return (
                            <td
                              key={step.id}
                              className={`p-0.5 text-center ${
                                isPhaseEnd
                                  ? 'border-r border-slate-200'
                                  : 'border-r border-slate-100/40'
                              }`}
                            >
                              <div
                                title={`${phase.title} already completed`}
                                className="w-full h-6 flex items-center justify-center"
                              >
                                <span className="w-1 h-1 rounded-full bg-slate-200" />
                              </div>
                            </td>
                          );
                        }

                        return (
                          <td
                            key={step.id}
                            className={`p-0.5 text-center ${
                              isPhaseEnd
                                ? 'border-r border-slate-200'
                                : 'border-r border-slate-100/70'
                            }`}
                          >
                            <button
                              type="button"
                              disabled={!quickEditMode || isSaving}
                              onClick={() => handleToggleCell(doc, step.id)}
                              title={`Dr. ${doc.firstName} ${doc.lastName} · ${phase.title}: ${step.label} — ${
                                isDone
                                  ? 'Passed ✓'
                                  : isCurrentPhase
                                    ? 'Remaining in Current Level'
                                    : 'Upcoming Level'
                              }${quickEditMode ? ' (Click to toggle)' : ''}`}
                              className={`w-full h-6 rounded-[5px] flex items-center justify-center transition-all ${
                                isDone
                                  ? `${phase.barBg} text-white shadow-[inset_0_-1px_0_rgba(0,0,0,0.14)]`
                                  : isCurrentPhase
                                    ? `${phase.softBg} border border-dashed ${phase.softBorder}`
                                    : 'bg-slate-100/85 border border-slate-200/70'
                              } ${
                                quickEditMode
                                  ? 'cursor-pointer hover:scale-110 hover:ring-2 hover:ring-navy-400'
                                  : 'cursor-default'
                              }`}
                            >
                              {isDone && <Check className="w-3 h-3" strokeWidth={3} />}
                            </button>
                          </td>
                        );
                      });
                    })}

                    {/* Remaining Steps to Board Cert */}
                    <td className="px-2.5 py-1.5 text-center whitespace-nowrap border-l border-slate-200">
                      <span
                        className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[10.5px] font-extrabold ${
                          remainingCount <= 3
                            ? 'bg-violet-100 text-violet-800'
                            : remainingCount <= 6
                              ? 'bg-orange-100 text-orange-800'
                              : remainingCount <= 12
                                ? 'bg-sky-100 text-sky-800'
                                : 'bg-emerald-50 text-emerald-800'
                        }`}
                      >
                        {remainingCount} left
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer Footnote matching PDF */}
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
          <div>
            <strong className="text-navy-900">After Board Certification:</strong> Credentialed
            Reviewer Program · Credentialed Instructor Program
          </div>
          <div className="text-[10.5px] text-slate-500">
            Data synced from NUCCA Certification Review (Dec 2026) · Level 3 &amp; Board each
            require 1 Adjusting Video Evaluation.
          </div>
        </div>
      </div>
    </div>
  );
};
