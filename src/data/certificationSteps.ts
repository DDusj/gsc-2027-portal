import { CandidacyLevel, DoctorProfile } from '../types';

export type CertPhaseId = 'level1' | 'level2' | 'level3' | 'board';

export interface CertStepDef {
  id: string;
  phase: CertPhaseId;
  shortLabel: string;
  label: string;
  note?: string;
}

export interface CertPhaseDef {
  id: CertPhaseId;
  title: string;
  categoryTitle: string;
  subtitle: string;
  reviewer: string;
  colorHex: string;
  headerBg: string;
  barBg: string;
  softBg: string;
  softBorder: string;
  textColor: string;
  videoNote?: string;
  steps: CertStepDef[];
}

export const CERT_PHASES: CertPhaseDef[] = [
  {
    id: 'level1',
    title: 'LEVEL 1',
    categoryTitle: 'Level 1 Candidacy',
    subtitle: 'Image Positioning ONLY',
    reviewer: 'Any Board Certified Doctor',
    colorHex: '#059669',
    headerBg: 'bg-emerald-600',
    barBg: 'bg-emerald-500',
    softBg: 'bg-emerald-50',
    softBorder: 'border-emerald-300',
    textColor: 'text-emerald-700',
    steps: [
      { id: 'l1_reg', phase: 'level1', shortLabel: 'Reg.', label: 'Level 1 Registration & Payment' },
      { id: 'l1_knowledge', phase: 'level1', shortLabel: 'Know.', label: 'Knowledge Exam' },
      { id: 'l1_practical', phase: 'level1', shortLabel: 'Prac.', label: 'Practical Exam' },
      { id: 'l1_alignment', phase: 'level1', shortLabel: 'Align', label: 'Alignment Films' },
      { id: 'l1_set1', phase: 'level1', shortLabel: '1 Set', label: '1 Pre/Post X-ray Set' },
      {
        id: 'l1_5pre',
        phase: 'level1',
        shortLabel: '5 Pre',
        label: '5 Consecutive Pre X-ray Sets',
        note: 'After Alignment + 1 Pre/Post Set',
      },
      {
        id: 'l1_2prepost',
        phase: 'level1',
        shortLabel: '2 P/P',
        label: '2 Consecutive Pre/Post X-ray Sets',
        note: 'After Alignment + 1 Pre/Post Set',
      },
    ],
  },
  {
    id: 'level2',
    title: 'LEVEL 2',
    categoryTitle: 'Level 2 Candidacy',
    subtitle: 'Positioning & Analysis ONLY',
    reviewer: 'Credentialed Reviewer',
    colorHex: '#0284c7',
    headerBg: 'bg-sky-600',
    barBg: 'bg-sky-500',
    softBg: 'bg-sky-50',
    softBorder: 'border-sky-300',
    textColor: 'text-sky-700',
    steps: [
      { id: 'l2_reg', phase: 'level2', shortLabel: 'Reg.', label: 'Level 2 Registration & Payment' },
      { id: 'l2_knowledge', phase: 'level2', shortLabel: 'Know.', label: 'Knowledge Exam' },
      { id: 'l2_practical', phase: 'level2', shortLabel: 'Prac.', label: 'Practical Exam' },
      {
        id: 'l2_set1',
        phase: 'level2',
        shortLabel: '1 Set',
        label: '1 Analyzed Pre/Post X-ray Set',
      },
      {
        id: 'l2_5pre',
        phase: 'level2',
        shortLabel: '5 Pre',
        label: '5 Consecutive Analyzed Pre Sets',
        note: 'After initial 1 Pre/Post Set',
      },
      {
        id: 'l2_2prepost',
        phase: 'level2',
        shortLabel: '2 P/P',
        label: '2 Consecutive Analyzed Pre/Post Sets',
        note: 'After initial 1 Pre/Post Set',
      },
    ],
  },
  {
    id: 'level3',
    title: 'LEVEL 3',
    categoryTitle: 'Level 3 Candidacy',
    subtitle: 'Imaging, Analysis & Correction',
    reviewer: 'Credentialed Reviewer',
    colorHex: '#ea580c',
    headerBg: 'bg-orange-600',
    barBg: 'bg-orange-500',
    softBg: 'bg-orange-50',
    softBorder: 'border-orange-300',
    textColor: 'text-orange-700',
    videoNote: '1 submitted case must include Adjusting Video Evaluation',
    steps: [
      { id: 'l3_reg', phase: 'level3', shortLabel: 'Reg.', label: 'Level 3 Registration & Payment' },
      { id: 'l3_practical', phase: 'level3', shortLabel: 'Prac.', label: 'Practical Exam' },
      {
        id: 'l3_set1',
        phase: 'level3',
        shortLabel: '1 Set',
        label: '1 Pre/Post Set + Biomechanics Test',
      },
      {
        id: 'l3_set2',
        phase: 'level3',
        shortLabel: '2 Con',
        label: '2 Consecutive Pre/Post + Biomechanics',
      },
      {
        id: 'l3_set3',
        phase: 'level3',
        shortLabel: '3 Con',
        label: '3 Consecutive Pre/Post + Biomechanics',
      },
      {
        id: 'l3_set4',
        phase: 'level3',
        shortLabel: '4 Con',
        label: '4 Consecutive Pre/Post + Biomechanics (2 Reviewers + Video)',
      },
    ],
  },
  {
    id: 'board',
    title: 'BOARD CERT',
    categoryTitle: 'Board Certification Candidacy',
    subtitle: 'Consistency',
    reviewer: 'Co-chair of S&C',
    colorHex: '#7c3aed',
    headerBg: 'bg-violet-700',
    barBg: 'bg-violet-600',
    softBg: 'bg-violet-50',
    softBorder: 'border-violet-300',
    textColor: 'text-violet-700',
    videoNote: '1 of 10 cases must include Adjusting Video Evaluation',
    steps: [
      { id: 'bc_reg', phase: 'board', shortLabel: 'Reg.', label: 'Board Certification Registration' },
      { id: 'bc_practical', phase: 'board', shortLabel: 'Prac.', label: 'Practical Exam' },
      {
        id: 'bc_set10',
        phase: 'board',
        shortLabel: '10 Set',
        label: '10 Consecutive Pre/Post + Biomechanics (2 Reviewers + Video)',
      },
      { id: 'bc_interview', phase: 'board', shortLabel: 'Intv.', label: 'Board Interview' },
    ],
  },
];

export const ALL_CERT_STEPS: CertStepDef[] = CERT_PHASES.flatMap((p) => p.steps);

const L1_IDS = CERT_PHASES[0].steps.map((s) => s.id);
const L2_IDS = CERT_PHASES[1].steps.map((s) => s.id);
const L3_IDS = CERT_PHASES[2].steps.map((s) => s.id);
const BC_IDS = CERT_PHASES[3].steps.map((s) => s.id);

export const PHASE_INDEX: Record<CertPhaseId, number> = {
  level1: 0,
  level2: 1,
  level3: 2,
  board: 3,
};

export function getStartingPhaseIndex(level: CandidacyLevel): number {
  switch (level) {
    case 'Board Certified':
      return 4;
    case 'Board Cert Candidacy':
      return 3;
    case 'Level 3 Candidacy':
      return 2;
    case 'Level 2 Candidacy':
      return 1;
    case 'Level 1 Candidacy':
    case 'Working on Level 1':
    default:
      return 0;
  }
}

export function getDefaultCompletedSteps(level: CandidacyLevel): string[] {
  switch (level) {
    case 'Board Certified':
      return [...L1_IDS, ...L2_IDS, ...L3_IDS, ...BC_IDS];
    case 'Board Cert Candidacy':
      return [...L1_IDS, ...L2_IDS, ...L3_IDS, 'bc_reg'];
    case 'Level 3 Candidacy':
      return [...L1_IDS, ...L2_IDS, 'l3_reg'];
    case 'Level 2 Candidacy':
      return [...L1_IDS, 'l2_reg'];
    case 'Level 1 Candidacy':
    case 'Working on Level 1':
    default:
      return ['l1_reg'];
  }
}

export function getActivePhaseForLevel(level: CandidacyLevel): CertPhaseId | 'done' {
  switch (level) {
    case 'Board Certified':
      return 'done';
    case 'Board Cert Candidacy':
      return 'board';
    case 'Level 3 Candidacy':
      return 'level3';
    case 'Level 2 Candidacy':
      return 'level2';
    case 'Level 1 Candidacy':
    case 'Working on Level 1':
    default:
      return 'level1';
  }
}

export function getDoctorCompletedSteps(doc: DoctorProfile): Set<string> {
  if (doc.completedCertSteps && Array.isArray(doc.completedCertSteps)) {
    return new Set(doc.completedCertSteps);
  }
  return new Set(getDefaultCompletedSteps(doc.candidacyLevel));
}

export function getDaysSinceSubmission(isoDate?: string): number | null {
  if (!isoDate) return null;
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const subUtc = Date.UTC(parts[0], parts[1] - 1, parts[2]);
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.floor((todayUtc - subUtc) / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
}

export function formatSubmissionDate(isoDate?: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return isoDate;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function getDoctorCertProgress(doc: DoctorProfile): {
  completed: number;
  total: number;
  percent: number;
  nextStepLabel: string;
} {
  const doneSet = getDoctorCompletedSteps(doc);
  const total = ALL_CERT_STEPS.length;
  const completed = ALL_CERT_STEPS.filter((s) => doneSet.has(s.id)).length;
  const next = ALL_CERT_STEPS.find((s) => !doneSet.has(s.id));
  return {
    completed,
    total,
    percent: Math.round((completed / total) * 100),
    nextStepLabel: next
      ? `${CERT_PHASES.find((p) => p.id === next.phase)?.title}: ${next.label}`
      : 'NUCCA Board Certified',
  };
}
