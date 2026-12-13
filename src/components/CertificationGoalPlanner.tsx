import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Flag,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { DoctorCertGoals, DoctorProfile } from '../types';
import {
  CERT_PHASES,
  CertPhaseId,
  getDoctorCompletedSteps,
  getStartingPhaseIndex,
} from '../data/certificationSteps';

interface CertificationGoalPlannerProps {
  doctor: DoctorProfile;
  goals: DoctorCertGoals;
  onChange: (next: DoctorCertGoals) => void;
}

interface ScheduledMilestone {
  stepId: string;
  phaseId: CertPhaseId;
  phaseTitle: string;
  phaseColor: string;
  label: string;
  submitBy: string; // YYYY-MM-DD
  passBy: string; // YYYY-MM-DD
  reviewDays: number;
  weight: number;
}

const STEP_WEIGHTS: Record<string, { weight: number; reviewDays: number }> = {
  // Level 1
  l1_reg: { weight: 0.4, reviewDays: 0 },
  l1_knowledge: { weight: 0.8, reviewDays: 0 },
  l1_practical: { weight: 0.8, reviewDays: 0 },
  l1_alignment: { weight: 1.0, reviewDays: 14 },
  l1_set1: { weight: 1.2, reviewDays: 14 },
  l1_5pre: { weight: 2.0, reviewDays: 14 },
  l1_2prepost: { weight: 1.8, reviewDays: 14 },
  // Level 2
  l2_reg: { weight: 0.4, reviewDays: 0 },
  l2_knowledge: { weight: 0.8, reviewDays: 0 },
  l2_practical: { weight: 0.8, reviewDays: 0 },
  l2_set1: { weight: 1.4, reviewDays: 14 },
  l2_5pre: { weight: 2.2, reviewDays: 14 },
  l2_2prepost: { weight: 2.0, reviewDays: 14 },
  // Level 3
  l3_reg: { weight: 0.4, reviewDays: 0 },
  l3_practical: { weight: 1.0, reviewDays: 0 },
  l3_set1: { weight: 1.6, reviewDays: 14 },
  l3_set2: { weight: 2.0, reviewDays: 14 },
  l3_set3: { weight: 2.4, reviewDays: 14 },
  l3_set4: { weight: 2.8, reviewDays: 21 },
  // Board Cert (split 10 consecutive sets cleanly into two 5-set milestones for realistic pacing!)
  bc_reg: { weight: 0.5, reviewDays: 0 },
  bc_practical: { weight: 1.0, reviewDays: 0 },
  bc_set5a: { weight: 3.0, reviewDays: 21 },
  bc_set5b: { weight: 3.0, reviewDays: 21 },
  bc_interview: { weight: 1.2, reviewDays: 7 },
};

function addDays(baseMs: number, days: number): string {
  const d = new Date(baseMs + days * 86400 * 1000);
  return d.toISOString().slice(0, 10);
}

function fmtNiceDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function parseDateMs(iso?: string): number | null {
  if (!iso) return null;
  const ms = new Date(`${iso}T12:00:00`).getTime();
  return Number.isFinite(ms) ? ms : null;
}

const GOAL_FIELD_MAP: Record<CertPhaseId, keyof DoctorCertGoals> = {
  level1: 'level1TargetDate',
  level2: 'level2TargetDate',
  level3: 'level3TargetDate',
  board: 'boardCertTargetDate',
};

export const CertificationGoalPlanner: React.FC<CertificationGoalPlannerProps> = ({
  doctor,
  goals,
  onChange,
}) => {
  const startPhaseIdx = getStartingPhaseIndex(doctor.candidacyLevel);

  // Instructors / Board Certified / GSC Chair do not need candidate level goals
  if (
    doctor.isInstructor ||
    doctor.candidacyLevel === 'Board Certified' ||
    doctor.candidacyLevel === 'GSC Chair' ||
    startPhaseIdx >= 4
  ) {
    return null;
  }

  const remainingPhases = CERT_PHASES.slice(startPhaseIdx);
  const completedSteps = useMemo(() => new Set(getDoctorCompletedSteps(doctor)), [doctor]);

  const schedule = useMemo(() => {
    const todayMs = new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00').getTime();

    // Build flat list of remaining steps per phase (splitting bc_set10 into 1st 5 sets + 2nd 5 sets)
    const phaseSteps = remainingPhases.map((phase) => {
      const items: { id: string; label: string; weight: number; reviewDays: number }[] = [];
      for (const st of phase.steps) {
        if (completedSteps.has(st.id)) continue;
        if (st.id === 'bc_set10') {
          items.push({
            id: 'bc_set5a',
            label: 'Board Cert — 1st 5 Consecutive Pre/Post Sets + Biomechanics',
            weight: STEP_WEIGHTS.bc_set5a.weight,
            reviewDays: STEP_WEIGHTS.bc_set5a.reviewDays,
          });
          items.push({
            id: 'bc_set5b',
            label: 'Board Cert — 2nd 5 Consecutive Pre/Post Sets (incl. Adjusting Video)',
            weight: STEP_WEIGHTS.bc_set5b.weight,
            reviewDays: STEP_WEIGHTS.bc_set5b.reviewDays,
          });
        } else {
          const meta = STEP_WEIGHTS[st.id] || { weight: 1.5, reviewDays: 14 };
          items.push({
            id: st.id,
            label: st.label,
            weight: meta.weight,
            reviewDays: meta.reviewDays,
          });
        }
      }
      return { phase, items, totalWeight: items.reduce((a, b) => a + b.weight, 0) };
    });

    // Determine effective end timestamp for each phase based on user-entered goal dates
    // If user only sets a later goal (e.g., Board Cert target date), auto-proportion earlier phases!
    const rawTargets = phaseSteps.map((ps) => parseDateMs(goals[GOAL_FIELD_MAP[ps.phase.id]] as string | undefined));
    const hasAnyGoal = rawTargets.some((t) => t !== null && t > todayMs);
    if (!hasAnyGoal) {
      return { milestones: [] as ScheduledMilestone[], avgDaysPerSet: 0, pace: 'none' as const };
    }

    // Fill anchor intervals cleanly
    const resolvedEndMs: (number | null)[] = [...rawTargets];
    let anchorStartIdx = 0;
    let anchorStartMs = todayMs;

    for (let i = 0; i < resolvedEndMs.length; i++) {
      if (resolvedEndMs[i] !== null) {
        const spanEndMs = Math.max(anchorStartMs + 14 * 86400 * 1000, resolvedEndMs[i]!);
        resolvedEndMs[i] = spanEndMs;
        // Fill any intermediate blanks between anchorStartIdx..i-1 proportionally by weight
        if (i > anchorStartIdx) {
          let sumW = 0;
          for (let j = anchorStartIdx; j <= i; j++) sumW += Math.max(1, phaseSteps[j].totalWeight);
          let accW = 0;
          for (let j = anchorStartIdx; j < i; j++) {
            accW += Math.max(1, phaseSteps[j].totalWeight);
            resolvedEndMs[j] = anchorStartMs + ((spanEndMs - anchorStartMs) * accW) / sumW;
          }
        }
        anchorStartMs = spanEndMs;
        anchorStartIdx = i + 1;
      }
    }

    const milestones: ScheduledMilestone[] = [];
    let cursorMs = todayMs;
    let totalDaysAllocated = 0;
    let xraySetCount = 0;

    for (let i = 0; i < phaseSteps.length; i++) {
      const endMs = resolvedEndMs[i];
      if (!endMs) break; // stop after the latest goal entered by the doctor
      const { phase, items, totalWeight } = phaseSteps[i];
      const windowMs = Math.max(7 * 86400 * 1000, endMs - cursorMs);
      const effectiveTotalW = Math.max(1, totalWeight);

      let accW = 0;
      for (const item of items) {
        accW += item.weight;
        const passMs = cursorMs + (windowMs * accW) / effectiveTotalW;
        const reviewLeadMs = item.reviewDays * 86400 * 1000;
        const submitMs = Math.max(todayMs + 2 * 86400 * 1000, passMs - reviewLeadMs);
        milestones.push({
          stepId: item.id,
          phaseId: phase.id,
          phaseTitle: phase.title,
          phaseColor: phase.headerBg,
          label: item.label,
          submitBy: addDays(submitMs, 0),
          passBy: addDays(passMs, 0),
          reviewDays: item.reviewDays,
          weight: item.weight,
        });
        if (item.reviewDays > 0) xraySetCount += 1;
      }
      totalDaysAllocated += windowMs / (86400 * 1000);
      cursorMs = endMs;
    }

    const avgDaysPerSet = xraySetCount > 0 ? Math.round(totalDaysAllocated / xraySetCount) : 0;
    const pace: 'comfortable' | 'focused' | 'aggressive' =
      avgDaysPerSet >= 40 ? 'comfortable' : avgDaysPerSet >= 24 ? 'focused' : 'aggressive';

    return { milestones, avgDaysPerSet, pace };
  }, [remainingPhases, completedSteps, goals]);

  const setGoalDate = (phaseId: CertPhaseId, val: string) => {
    onChange({
      ...goals,
      [GOAL_FIELD_MAP[phaseId]]: val,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="rounded-2xl border-2 border-navy-200 bg-gradient-to-br from-navy-50/50 via-white to-gold-50/30 p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-navy-900 text-gold-300 flex items-center justify-center shrink-0">
            <Target className="w-4.5 h-4.5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-navy-950">
              NUCCA Certification Goal Setting &amp; Suggested Submission Plan
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Set your target completion date for <strong>Board Certification</strong> (and{' '}
              {remainingPhases
                .filter((p) => p.id !== 'board')
                .map((p) => p.title)
                .join(' / ')}
              ). We automatically calculate suggested <strong>Submit By</strong> and{' '}
              <strong>Pass By</strong> dates for every remaining set.
            </p>
          </div>
        </div>

        {schedule.milestones.length > 0 && (
          <span
            className={`px-3 py-1 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1.5 ${
              schedule.pace === 'comfortable'
                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                : schedule.pace === 'focused'
                  ? 'bg-sky-100 text-sky-900 border border-sky-300'
                  : 'bg-amber-100 text-amber-900 border border-amber-300'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            {schedule.pace === 'comfortable'
              ? `Steady Pace (~${schedule.avgDaysPerSet}d / set)`
              : schedule.pace === 'focused'
                ? `Focused Pace (~${schedule.avgDaysPerSet}d / set)`
                : `Aggressive Pace (~${schedule.avgDaysPerSet}d / set — Submit Early!)`}
          </span>
        )}
      </div>

      {/* Target Date Inputs — tailored to the doctor's remaining levels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {remainingPhases.map((phase) => {
          const fieldKey = GOAL_FIELD_MAP[phase.id];
          const val = (goals[fieldKey] as string) || '';
          const isBoard = phase.id === 'board';
          return (
            <div
              key={phase.id}
              className={`rounded-xl border p-3 space-y-1.5 ${
                isBoard
                  ? 'border-violet-300 bg-violet-50/40'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
                <Flag className={`w-3.5 h-3.5 ${isBoard ? 'text-violet-600' : 'text-gold-600'}`} />
                {isBoard ? 'Board Certification By' : `Pass ${phase.title} By`}
              </label>
              <input
                type="date"
                value={val}
                min="2026-12-13"
                onChange={(e) => setGoalDate(phase.id, e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-navy-950 focus:outline-none focus:ring-2 focus:ring-gold-400"
              />
              {isBoard && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {[
                    { label: 'Oct 2027', iso: '2027-10-15' },
                    { label: 'Apr 2028', iso: '2028-04-15' },
                    { label: 'Oct 2028', iso: '2028-10-15' },
                  ].map((p) => (
                    <button
                      key={p.iso}
                      type="button"
                      onClick={() => setGoalDate('board', p.iso)}
                      className="px-1.5 py-0.5 rounded bg-violet-100 hover:bg-violet-200 text-violet-900 text-[9.5px] font-bold"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Personal Commitment Note */}
      <div>
        <label className="block text-xs font-bold text-navy-800 mb-1">
          My Certification Commitment / Action Plan (Optional)
        </label>
        <input
          type="text"
          value={goals.commitmentNote || ''}
          onChange={(e) =>
            onChange({
              ...goals,
              commitmentNote: e.target.value,
              updatedAt: new Date().toISOString(),
            })
          }
          placeholder="e.g., Block 2 hours every Wednesday for X-ray analysis and submit on the 1st of each month..."
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-400"
        />
      </div>

      {/* Auto-Suggested Set-by-Set Submission & Pass-By Roadmap */}
      {schedule.milestones.length > 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-4 py-2.5 bg-navy-950 text-white flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-extrabold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-gold-400" />
              Suggested Set-by-Set Submission &amp; Pass-By Schedule ({schedule.milestones.length}{' '}
              remaining milestones)
            </div>
            <span className="text-[10.5px] text-slate-300">
              Includes 14–21 day NUCCA review turnaround buffer per X-ray set
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-600">
                  <th className="px-3.5 py-2">Level</th>
                  <th className="px-3.5 py-2">Required Set / Milestone</th>
                  <th className="px-3.5 py-2 text-center whitespace-nowrap">
                    Suggested Submit By
                  </th>
                  <th className="px-3.5 py-2 text-center whitespace-nowrap">Target Pass By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {schedule.milestones.map((m) => (
                  <tr key={m.stepId} className="hover:bg-slate-50/80">
                    <td className="px-3.5 py-2 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-md text-white text-[10px] font-extrabold ${m.phaseColor}`}
                      >
                        {m.phaseTitle}
                      </span>
                    </td>
                    <td className="px-3.5 py-2 font-semibold text-navy-950">{m.label}</td>
                    <td className="px-3.5 py-2 text-center whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-sky-900 font-bold text-[11px]">
                        <Calendar className="w-3 h-3 text-sky-600" />
                        {fmtNiceDate(m.submitBy)}
                      </span>
                    </td>
                    <td className="px-3.5 py-2 text-center whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold text-[11px]">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        {fmtNiceDate(m.passBy)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {schedule.pace === 'aggressive' && (
            <div className="px-4 py-2 bg-amber-50 border-t border-amber-200 text-[11px] text-amber-900 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>
                <strong>Tip:</strong> This timeline is tight — aim to upload films on the{' '}
                <strong>1st of each month</strong> so reviewers can return results by the 15th with
                buffer for any resubmission.
              </span>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 px-4 py-3 text-xs text-slate-500 text-center">
          Enter your target <strong>Board Certification</strong> (or next level) date above to
          generate your personalized set-by-set <strong>Submit By</strong> &amp;{' '}
          <strong>Pass By</strong> schedule.
        </div>
      )}
    </div>
  );
};
