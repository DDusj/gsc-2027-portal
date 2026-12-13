import {
  CandidacyLevel,
  DoctorOverride,
  DoctorProfile,
  EventPreferences,
  InstructorReimbursementReceipt,
  ReimbursementCategory,
  SocialMediaMap,
  SocialPlatformKey,
} from '../types';
import { getDefaultTeamLeaderIds, getDoctorPeerTeams, isPeerTeamLeader } from '../data/peerReviewTeams';

export const HAMPTON_BOOKING_URL = 'https://group.hamptoninn.com/xkjat6';
export const GSC_SIGNUP_FORM_URL =
  'https://docs.google.com/forms/d/14SaBqEjYkGS2jV5kUsX1Bfw6sfT1yjYBkHL-PBOnCNI/viewform';
export const GSC_PHOTOS_DRIVE_URL =
  'https://drive.google.com/drive/folders/1A1-6wUfZw2HQWVmn07YVmida1z3Le_pv';

export interface ReimbursementCategorySpec {
  key: ReimbursementCategory;
  label: string;
  shortLabel: string;
  cap: number | null; // null = pre-approved actual cost
  description: string;
  examples: string;
}

/**
 * Agreed GSC Instructor reimbursement categories & caps
 * (per GSC Instructor Agreement & GSC 2026–2027 Instructor Reimbursement Schedule;
 * Hotel at Hampton Inn Carefree is booked & paid directly by GSC from Tue Feb 2 – Sun Feb 7, 2027,
 * and course meals + Sat Debrief Dinner are provided directly by GSC).
 */
export const REIMBURSEMENT_CATEGORIES: ReimbursementCategorySpec[] = [
  {
    key: 'airfare',
    label: 'Round-Trip Airfare & Baggage',
    shortLabel: 'Airfare',
    cap: 500,
    description: 'Round-trip flights and checked baggage fees for GSC 2027 — capped at $500.',
    examples: 'e.g. Delta / United / Southwest round-trip ticket, checked bag fee',
  },
  {
    key: 'transportation',
    label: 'Transportation (Airport / Rental / Fuel)',
    shortLabel: 'Transportation',
    cap: 300,
    description: 'Airport commute, Uber/Lyft, rental car, fuel, or parking — capped at $300.',
    examples: 'e.g. PHX airport Uber/shuttle, rental car, gas, airport parking',
  },
  {
    key: 'course_supplies',
    label: 'Approved GSC Course Supplies',
    shortLabel: 'Course Supplies',
    cap: null,
    description: 'Pre-approved local supplies or materials purchased for GSC 2027 (actual receipt with Admin approval).',
    examples: 'e.g. Foam squares, pins, rulers, handouts, AV / storage media',
  },
];

export function computeReimbursementTotals(receipts: InstructorReimbursementReceipt[] = []) {
  const byCategory: Record<
    ReimbursementCategory,
    { submitted: number; reimbursable: number; cap: number | null; remaining: number | null; count: number }
  > = {
    airfare: { submitted: 0, reimbursable: 0, cap: 500, remaining: 500, count: 0 },
    transportation: { submitted: 0, reimbursable: 0, cap: 300, remaining: 300, count: 0 },
    course_supplies: { submitted: 0, reimbursable: 0, cap: null, remaining: null, count: 0 },
  };

  let reimbursedTotal = 0;
  for (const r of receipts) {
    const amt = Number(r.amount) || 0;
    const bucket = byCategory[r.category];
    if (bucket) {
      bucket.submitted += amt;
      bucket.count += 1;
    }
    if (r.status === 'reimbursed') {
      reimbursedTotal += amt;
    }
  }

  let totalSubmitted = 0;
  let totalReimbursable = 0;
  for (const spec of REIMBURSEMENT_CATEGORIES) {
    const b = byCategory[spec.key];
    b.submitted = Math.round(b.submitted * 100) / 100;
    b.reimbursable =
      spec.cap !== null ? Math.min(b.submitted, spec.cap) : b.submitted;
    b.reimbursable = Math.round(b.reimbursable * 100) / 100;
    b.remaining =
      spec.cap !== null ? Math.max(0, Math.round((spec.cap - b.submitted) * 100) / 100) : null;
    totalSubmitted += b.submitted;
    totalReimbursable += b.reimbursable;
  }

  return {
    byCategory,
    totalSubmitted: Math.round(totalSubmitted * 100) / 100,
    totalReimbursable: Math.round(totalReimbursable * 100) / 100,
    reimbursedTotal: Math.round(reimbursedTotal * 100) / 100,
  };
}

export const SOCIAL_PLATFORMS: {
  key: SocialPlatformKey;
  label: string;
  placeholder: string;
  baseUrl: string;
}[] = [
  {
    key: 'facebook',
    label: 'Facebook Page',
    placeholder: 'facebook.com/yourclinic or @yourpage',
    baseUrl: 'https://facebook.com/',
  },
  {
    key: 'facebookPersonal',
    label: 'Personal Facebook',
    placeholder: 'facebook.com/your.name',
    baseUrl: 'https://facebook.com/',
  },
  {
    key: 'instagram',
    label: 'Instagram',
    placeholder: '@yourhandle',
    baseUrl: 'https://instagram.com/',
  },
  {
    key: 'x',
    label: 'X (Twitter)',
    placeholder: '@yourhandle',
    baseUrl: 'https://x.com/',
  },
  {
    key: 'threads',
    label: 'Threads',
    placeholder: '@yourhandle',
    baseUrl: 'https://www.threads.net/@',
  },
  {
    key: 'tiktok',
    label: 'TikTok',
    placeholder: '@yourhandle',
    baseUrl: 'https://www.tiktok.com/@',
  },
  {
    key: 'youtube',
    label: 'YouTube',
    placeholder: 'youtube.com/@yourchannel',
    baseUrl: 'https://www.youtube.com/',
  },
];

export const CANDIDACY_LEVELS: CandidacyLevel[] = [
  'GSC Chair',
  'Board Certified',
  'Board Cert Candidacy',
  'Level 3 Candidacy',
  'Level 2 Candidacy',
  'Level 1 Candidacy',
  'Working on Level 1',
];

export const CANDIDACY_RANK: Record<CandidacyLevel, number> = {
  'GSC Chair': 0,
  'Board Certified': 1,
  'Board Cert Candidacy': 2,
  'Level 3 Candidacy': 3,
  'Level 2 Candidacy': 4,
  'Level 1 Candidacy': 5,
  'Working on Level 1': 6,
};

export function formatMemberName(doc: Pick<DoctorProfile, 'firstName' | 'lastName' | 'credential'>): string {
  if (doc.credential === 'GSC Chair') {
    return `${doc.firstName} ${doc.lastName}`;
  }
  return `Dr. ${doc.firstName} ${doc.lastName}`;
}

export function createEmptySocialMedia(
  initial?: Partial<Record<SocialPlatformKey, string>>
): SocialMediaMap {
  return {
    facebook: { value: initial?.facebook ?? '', optOut: false },
    facebookPersonal: { value: initial?.facebookPersonal ?? '', optOut: false },
    instagram: { value: initial?.instagram ?? '', optOut: false },
    x: { value: initial?.x ?? '', optOut: false },
    threads: { value: initial?.threads ?? '', optOut: false },
    tiktok: { value: initial?.tiktok ?? '', optOut: false },
    youtube: { value: initial?.youtube ?? '', optOut: false },
  };
}

export const CAREFREE_OFFICE_LOCATION =
  "Dr. Dickholtz's Carefree Office (7301 E. Sundance Trail, Suite B202, Carefree, AZ 85377)";

export interface XrayPracticalSlot {
  id: string;
  day: string;
  date: string;
  time: string;
  shortLabel: string;
  location: string;
}

export const XRAY_PRACTICAL_SLOTS: XrayPracticalSlot[] = [
  { id: 'wed_1700', day: 'Wednesday', date: 'Feb 3', time: '5:00 PM – 6:00 PM', shortLabel: 'Wed 5:00 PM', location: 'Carefree Office' },
  { id: 'wed_2130', day: 'Wednesday', date: 'Feb 3', time: '9:30 PM – 10:30 PM', shortLabel: 'Wed 9:30 PM', location: 'Carefree Office' },
  { id: 'thu_0530', day: 'Thursday', date: 'Feb 4', time: '5:30 AM – 6:30 AM', shortLabel: 'Thu 5:30 AM', location: 'Carefree Office' },
  { id: 'thu_0630', day: 'Thursday', date: 'Feb 4', time: '6:30 AM – 7:30 AM', shortLabel: 'Thu 6:30 AM', location: 'Carefree Office' },
  { id: 'thu_2130', day: 'Thursday', date: 'Feb 4', time: '9:30 PM – 10:30 PM', shortLabel: 'Thu 9:30 PM', location: 'Carefree Office' },
  { id: 'fri_0530', day: 'Friday', date: 'Feb 5', time: '5:30 AM – 6:30 AM', shortLabel: 'Fri 5:30 AM', location: 'Carefree Office' },
  { id: 'fri_0630', day: 'Friday', date: 'Feb 5', time: '6:30 AM – 7:30 AM', shortLabel: 'Fri 6:30 AM', location: 'Carefree Office' },
  { id: 'fri_2130', day: 'Friday', date: 'Feb 5', time: '9:30 PM – 10:30 PM', shortLabel: 'Fri 9:30 PM', location: 'Carefree Office' },
  { id: 'sat_0530', day: 'Saturday', date: 'Feb 6', time: '5:30 AM – 6:30 AM', shortLabel: 'Sat 5:30 AM', location: 'Carefree Office' },
  { id: 'sat_0630', day: 'Saturday', date: 'Feb 6', time: '6:30 AM – 7:30 AM', shortLabel: 'Sat 6:30 AM', location: 'Carefree Office' },
];

export function getXraySlotLabel(slotId?: string): string {
  if (!slotId) return '';
  const found = XRAY_PRACTICAL_SLOTS.find((s) => s.id === slotId);
  return found ? `${found.day} ${found.date} · ${found.time} (${found.location})` : slotId;
}

export function createDefaultEventPreferences(): EventPreferences {
  return {
    preferredDrinks: '',
    dietaryRestrictions: '',
    stayingAtHotel: '',
    alternateLodging: '',
    roomBooked: '',
    roommateStatus: '',
    roommateDoctorId: '',
    roommateNotes: '',
    xrayPracticalTop3: [],
    xrayPracticalRequestedAt: '',
    xrayPracticalAssignedSlot: '',
    adjustmentGroupLeaders: [],
    thursdayDinnerRsvp: '',
    thursdayAdditionalGuests: 0,
    fridayDinnerRsvp: '',
    fridayAdditionalGuests: 0,
    wednesdayDinnerRsvp: '',
    saturdayDinnerRsvp: '',
    dinnerGuestNotes: '',
    extraTShirtSize: '',
    extraTShirtQty: 0,
    hasGscCoordinator: '',
    buyExtraCoordinator: '',
    extraCoordinatorQty: 0,
    russamanoService: '',
    russamanoServiceType: '',
    russamanoNotes: '',
    wantVertexSquare: '',
    vertexSquareQty: 0,
    wantStansHipCalipers: '',
    stansHipCalipersQty: 0,
  };
}

export const FACULTY_DISPLAY_ORDER = [
  'michael-russamano',
  'jack-stockwell',
  'marcella-ziska',
  'daiki-ishiyama',
  'lisa-dickholtz',
];

export function sortDoctors(doctors: DoctorProfile[]): DoctorProfile[] {
  return [...doctors].sort((a, b) => {
    // 1. Faculty & Leadership first in exact LP order: Michael > Jack > Marcella > Daiki > Lisa
    if (a.isInstructor !== b.isInstructor) {
      return a.isInstructor ? -1 : 1;
    }
    if (a.isInstructor && b.isInstructor) {
      const ia = FACULTY_DISPLAY_ORDER.indexOf(a.id);
      const ib = FACULTY_DISPLAY_ORDER.indexOf(b.id);
      const rDiff = (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      if (rDiff !== 0) return rDiff;
    }
    // 2. Higher candidacy level next
    const rankDiff = CANDIDACY_RANK[a.candidacyLevel] - CANDIDACY_RANK[b.candidacyLevel];
    if (rankDiff !== 0) return rankDiff;
    // 3. Alphabetical by last name, then first name
    const lastCmp = a.lastName.localeCompare(b.lastName);
    if (lastCmp !== 0) return lastCmp;
    return a.firstName.localeCompare(b.firstName);
  });
}

export function mergeDoctorWithOverride(
  base: DoctorProfile,
  override?: DoctorOverride
): DoctorProfile {
  const defaultLeaders = getDefaultTeamLeaderIds(base.id);
  const overrideHasLeaders =
    override?.eventPreferences !== undefined &&
    'adjustmentGroupLeaders' in override.eventPreferences;
  const resolvedLeaders = overrideHasLeaders
    ? (override?.eventPreferences?.adjustmentGroupLeaders ?? [])
    : base.eventPreferences.adjustmentGroupLeaders &&
        base.eventPreferences.adjustmentGroupLeaders.length > 0
      ? base.eventPreferences.adjustmentGroupLeaders
      : defaultLeaders;

  if (!override) {
    if (defaultLeaders.length === 0) return base;
    return {
      ...base,
      eventPreferences: {
        ...base.eventPreferences,
        adjustmentGroupLeaders: resolvedLeaders,
      },
    };
  }
  const mergedSocial: SocialMediaMap = {
    facebook: override.socialMedia?.facebook ?? base.socialMedia.facebook,
    facebookPersonal: override.socialMedia?.facebookPersonal ?? base.socialMedia.facebookPersonal,
    instagram: override.socialMedia?.instagram ?? base.socialMedia.instagram,
    x: override.socialMedia?.x ?? base.socialMedia.x,
    threads: override.socialMedia?.threads ?? base.socialMedia.threads,
    tiktok: override.socialMedia?.tiktok ?? base.socialMedia.tiktok,
    youtube: override.socialMedia?.youtube ?? base.socialMedia.youtube,
  };
  return {
    ...base,
    ...override,
    socialMedia: mergedSocial,
    certSubmission: override.certSubmission
      ? { ...(base.certSubmission ?? {}), ...override.certSubmission }
      : base.certSubmission,
    eventPreferences: {
      ...base.eventPreferences,
      ...(override.eventPreferences ?? {}),
      adjustmentGroupLeaders: resolvedLeaders,
    },
  };
}

export interface CompletionCheckItem {
  key: string;
  label: string;
  sectionId: string;
  ok: boolean;
}

export interface CompletionReport {
  completedCount: number;
  totalCount: number;
  percentage: number;
  missingFields: string[];
  checks: CompletionCheckItem[];
  isComplete: boolean;
}

export function getCompletionReport(doc: DoctorProfile): CompletionReport {
  const checks: CompletionCheckItem[] = [
    {
      key: 'preferredNickname',
      label: 'Nickname (What to Call You)',
      sectionId: 'sec-personal',
      ok: Boolean((doc.preferredNickname || '').trim()),
    },
    {
      key: 'certificateName',
      label: 'Official Name for Certificate',
      sectionId: 'sec-personal',
      ok: Boolean((doc.certificateName || '').trim()),
    },
    { key: 'clinicName', label: 'Clinic Name', sectionId: 'sec-business', ok: Boolean(doc.clinicName.trim()) },
    { key: 'clinicAddress', label: 'Clinic Address', sectionId: 'sec-business', ok: Boolean(doc.clinicAddress.trim()) },
    { key: 'businessPhone', label: 'Business Phone', sectionId: 'sec-business', ok: Boolean(doc.businessPhone.trim()) },
    { key: 'doctorPhoto', label: 'Doctor Portrait Photo', sectionId: 'sec-portrait', ok: Boolean(doc.doctorPhotoUrl.trim()) },
    { key: 'officePhoto', label: 'Office Photo', sectionId: 'sec-office-photo', ok: Boolean(doc.officePhotoUrl.trim()) },
    {
      key: 'socialMedia',
      label: 'Social Media (or N/A)',
      sectionId: 'sec-social',
      ok: SOCIAL_PLATFORMS.every(
        (p) => doc.socialMedia[p.key].optOut || Boolean(doc.socialMedia[p.key].value.trim())
      ),
    },
    { key: 'drinks', label: 'Preferred Drinks', sectionId: 'sec-drinks', ok: Boolean(doc.eventPreferences.preferredDrinks.trim()) },
    {
      key: 'dietary',
      label: 'Dietary Restrictions',
      sectionId: 'sec-dietary',
      ok: Boolean(doc.eventPreferences.dietaryRestrictions.trim()),
    },
    {
      key: 'hotel',
      label: 'Hotel Room & Roommate',
      sectionId: 'sec-hotel',
      ok: doc.isInstructor
        ? true
        : doc.eventPreferences.stayingAtHotel === 'No'
          ? Boolean((doc.eventPreferences.alternateLodging || '').trim())
          : Boolean(doc.eventPreferences.roomBooked) &&
            Boolean(
              doc.eventPreferences.roommateStatus === 'Solo' ||
                doc.eventPreferences.roommateStatus === 'Looking' ||
                (doc.eventPreferences.roommateStatus === 'Matched' &&
                  Boolean(doc.eventPreferences.roommateDoctorId))
            ),
    },
    {
      key: 'dinnerRsvp',
      label: 'Dinner RSVP (Thu & Fri)',
      sectionId: 'sec-dinner',
      ok:
        Boolean(doc.eventPreferences.thursdayDinnerRsvp) &&
        Boolean(doc.eventPreferences.fridayDinnerRsvp),
    },
    { key: 'tshirt', label: 'Extra GSC T-Shirt', sectionId: 'sec-tshirt', ok: Boolean(doc.eventPreferences.extraTShirtSize) },
    {
      key: 'coordinator',
      label: 'GSC Coordinator',
      sectionId: 'sec-equipment',
      ok:
        Boolean(doc.eventPreferences.hasGscCoordinator) &&
        Boolean(doc.eventPreferences.buyExtraCoordinator),
    },
    {
      key: 'russamano',
      label: 'Dr. Russamano Service',
      sectionId: 'sec-russamano',
      ok: Boolean(doc.eventPreferences.russamanoService),
    },
    { key: 'vertex', label: 'Vertex Square', sectionId: 'sec-equipment', ok: Boolean(doc.eventPreferences.wantVertexSquare) },
    { key: 'calipers', label: "Stan's Hip Calipers", sectionId: 'sec-equipment', ok: Boolean(doc.eventPreferences.wantStansHipCalipers) },
    {
      key: 'noRecordingConsent',
      label: 'No-Recording Consent Form',
      sectionId: 'sec-recording-consent',
      ok: Boolean(doc.noRecordingConsent?.agreed && doc.noRecordingConsent?.signedName?.trim()),
    },
  ];

  const completedCount = checks.filter((c) => c.ok).length;
  const totalCount = checks.length;
  const missingFields = checks.filter((c) => !c.ok).map((c) => c.label);
  return {
    completedCount,
    totalCount,
    percentage: Math.round((completedCount / totalCount) * 100),
    missingFields,
    checks,
    isComplete: missingFields.length === 0,
  };
}

export function getTierMeta(doc: DoctorProfile): {
  label: string;
  shortLabel: string;
  pinColor: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  ringColor: string;
} {
  if (doc.isInstructor) {
    if (doc.credential === 'GSC Chair') {
      return {
        label: 'Chair of the GSC · The Gregory Standard',
        shortLabel: 'GSC Chair',
        pinColor: '#b45309',
        badgeBg: 'bg-amber-100',
        badgeText: 'text-amber-950',
        badgeBorder: 'border-amber-400',
        ringColor: '#b45309',
      };
    }
    return {
      label: doc.credential === 'GSC Director' ? 'GSC Director · Board Certified' : 'GSC Instructor · Board Certified',
      shortLabel: doc.credential === 'GSC Director' ? 'GSC Director' : 'GSC Instructor',
      pinColor: '#c98e2a',
      badgeBg: 'bg-amber-50',
      badgeText: 'text-amber-900',
      badgeBorder: 'border-amber-300',
      ringColor: '#c98e2a',
    };
  }
  switch (doc.candidacyLevel) {
    case 'Board Certified':
      return {
        label: 'Board Certified',
        shortLabel: 'Board Certified',
        pinColor: '#102a43',
        badgeBg: 'bg-navy-900',
        badgeText: 'text-white',
        badgeBorder: 'border-navy-800',
        ringColor: '#102a43',
      };
    case 'Board Cert Candidacy':
      return {
        label: 'Board Cert Candidacy',
        shortLabel: 'Board Candidate',
        pinColor: '#7c3aed',
        badgeBg: 'bg-violet-50',
        badgeText: 'text-violet-800',
        badgeBorder: 'border-violet-200',
        ringColor: '#7c3aed',
      };
    case 'Level 3 Candidacy':
      return {
        label: 'Level 3 Candidacy',
        shortLabel: 'Level 3',
        pinColor: '#ea580c',
        badgeBg: 'bg-orange-50',
        badgeText: 'text-orange-800',
        badgeBorder: 'border-orange-200',
        ringColor: '#ea580c',
      };
    case 'Level 2 Candidacy':
      return {
        label: 'Level 2 Candidacy',
        shortLabel: 'Level 2',
        pinColor: '#0284c7',
        badgeBg: 'bg-sky-50',
        badgeText: 'text-sky-800',
        badgeBorder: 'border-sky-200',
        ringColor: '#0284c7',
      };
    case 'Level 1 Candidacy':
      return {
        label: 'Level 1 Candidacy',
        shortLabel: 'Level 1',
        pinColor: '#059669',
        badgeBg: 'bg-emerald-50',
        badgeText: 'text-emerald-800',
        badgeBorder: 'border-emerald-200',
        ringColor: '#059669',
      };
    default:
      return {
        label: 'Working on Level 1',
        shortLabel: 'Working on L1',
        pinColor: '#475569',
        badgeBg: 'bg-slate-100',
        badgeText: 'text-slate-700',
        badgeBorder: 'border-slate-200',
        ringColor: '#475569',
      };
  }
}

export function normalizeSocialHandle(rawValue: string): string {
  const val = rawValue.trim();
  if (!val) return '';
  // Leave full URLs or domain paths untouched
  if (
    /^https?:\/\//i.test(val) ||
    val.includes('.com') ||
    val.includes('.net') ||
    val.includes('.org') ||
    val.includes('/')
  ) {
    return val;
  }
  return val.startsWith('@') ? val : `@${val}`;
}

export function formatSocialUrl(platform: SocialPlatformKey, rawValue: string): string {
  const val = rawValue.trim();
  if (!val) return '';
  if (/^https?:\/\//i.test(val)) return val;
  if (val.includes('.com') || val.includes('.net') || val.includes('.org')) {
    return `https://${val.replace(/^\/+/, '')}`;
  }
  const clean = val.replace(/^@+/, '');
  if (!clean) return '';
  if (platform === 'youtube') {
    return `https://www.youtube.com/@${clean}`;
  }
  const meta = SOCIAL_PLATFORMS.find((p) => p.key === platform);
  if (!meta) return val;
  return `${meta.baseUrl}${clean}`;
}

export function formatWebsiteUrl(raw: string): string {
  const val = raw.trim();
  if (!val) return '';
  if (/^https?:\/\//i.test(val)) return val;
  return `https://${val}`;
}

export function exportDoctorsToCsv(doctors: DoctorProfile[]): string {
  const headers = [
    'Name',
    'Nickname',
    'Official Certificate Name',
    'Role',
    'Team Leader',
    'Candidacy Level',
    'Years Practicing',
    'Personal Email',
    'Cell Phone',
    'Clinic Name',
    'Clinic Address',
    'City',
    'State/Region',
    'Country',
    'Business Phone',
    'Website',
    'Doctor Official Photo URL',
    'Office Photo URL',
    'Facebook Page',
    'Personal Facebook',
    'Instagram',
    'X',
    'Threads',
    'TikTok',
    'YouTube',
    'Preferred Drinks',
    'Dietary Restrictions',
    'Staying at Hampton Inn?',
    'Hotel Room Booked',
    'Roommate Status',
    'Synced Roommate',
    'Alternate Lodging (Where Staying)',
    'Room Notes',
    'Instructor Reimbursable Total ($)',
    'X-Ray Practical Top 3 Choices',
    'X-Ray Practical Request Time (FCFS)',
    'X-Ray Practical Assigned Slot',
    'Adjustment Group Leaders (2)',
    'Thursday Dinner RSVP (Included)',
    'Thursday Additional Guests (Extra Charge)',
    'Friday Dinner RSVP (Included)',
    'Friday Additional Guests (Extra Charge)',
    'Wednesday Optional Dinner (Not Included)',
    'Saturday Optional Dinner (Not Included)',
    'Dinner Guest Notes',
    'Extra GSC T-Shirt Size',
    'Extra GSC T-Shirt Qty',
    'Has GSC Coordinator',
    'Buy Extra Coordinator',
    'Extra Coordinator Qty',
    'Dr. Russamano Service (Feb 2/3)',
    'Dr. Russamano Service Type & Fee',
    'Dr. Russamano Notes',
    'Want Vertex Square',
    'Vertex Square Qty',
    "Want Stan's Hip Calipers",
    "Stan's Hip Calipers Qty",
    'No-Recording Consent Signed',
    'Consent Signed By & Date',
    'Completion %',
    'Missing Fields',
  ];

  const escapeCsv = (val: string | number | undefined) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const socialVal = (doc: DoctorProfile, key: SocialPlatformKey) => {
    const entry = doc.socialMedia[key];
    if (entry.optOut) return 'N/A (Opted Out)';
    return entry.value || '';
  };

  const rows = doctors.map((d) => {
    const rep = getCompletionReport(d);
    const ep = d.eventPreferences;
    return [
      formatMemberName(d),
      d.preferredNickname || '',
      d.certificateName || '',
      d.credential,
      isPeerTeamLeader(d.id)
        ? `Team Leader (${getDoctorPeerTeams(d.id).map((t) => `Group ${t.teamNumber}`).join(', ')})`
        : '',
      d.candidacyLevel,
      d.yearsPracticing,
      d.email,
      d.cellPhone,
      d.clinicName,
      d.clinicAddress,
      d.city,
      d.stateRegion,
      d.country,
      d.businessPhone,
      d.website,
      d.doctorPhotoUrl,
      d.officePhotoUrl,
      socialVal(d, 'facebook'),
      socialVal(d, 'facebookPersonal'),
      socialVal(d, 'instagram'),
      socialVal(d, 'x'),
      socialVal(d, 'threads'),
      socialVal(d, 'tiktok'),
      socialVal(d, 'youtube'),
      ep.preferredDrinks,
      ep.dietaryRestrictions,
      d.isInstructor ? 'Booked by GSC (Tue–Sun)' : ep.stayingAtHotel === 'No' ? 'No (Elsewhere)' : ep.stayingAtHotel || (ep.roomBooked ? 'Yes' : ''),
      d.isInstructor ? 'Booked by GSC (Tue–Sun)' : ep.stayingAtHotel === 'No' ? 'N/A' : ep.roomBooked || '',
      d.isInstructor ? 'GSC Instructor Room' : ep.stayingAtHotel === 'No' ? 'Not at Hotel' : ep.roommateStatus || '',
      ep.roommateDoctorId
        ? (() => {
            const mate = doctors.find((x) => x.id === ep.roommateDoctorId);
            return mate ? formatMemberName(mate) : ep.roommateDoctorId;
          })()
        : '',
      ep.alternateLodging || '',
      ep.roommateNotes || '',
      d.isInstructor ? computeReimbursementTotals(d.reimbursementReceipts).totalReimbursable : '',
      (ep.xrayPracticalTop3 || []).map((id, i) => `#${i + 1} ${getXraySlotLabel(id)}`).join(' | '),
      ep.xrayPracticalRequestedAt || '',
      getXraySlotLabel(ep.xrayPracticalAssignedSlot),
      (ep.adjustmentGroupLeaders || [])
        .map((lid) => {
          const ldoc = doctors.find((x) => x.id === lid);
          return ldoc ? formatMemberName(ldoc) : lid;
        })
        .join(', '),
      ep.thursdayDinnerRsvp,
      ep.thursdayAdditionalGuests,
      ep.fridayDinnerRsvp,
      ep.fridayAdditionalGuests,
      ep.wednesdayDinnerRsvp || '',
      ep.saturdayDinnerRsvp || '',
      ep.dinnerGuestNotes,
      ep.extraTShirtSize,
      ep.extraTShirtQty,
      ep.hasGscCoordinator,
      ep.buyExtraCoordinator,
      ep.extraCoordinatorQty,
      ep.russamanoService,
      ep.russamanoServiceType || '',
      ep.russamanoNotes,
      ep.wantVertexSquare,
      ep.vertexSquareQty,
      ep.wantStansHipCalipers,
      ep.stansHipCalipersQty,
      d.noRecordingConsent?.agreed && d.noRecordingConsent?.signedName?.trim() ? 'Signed ✓' : 'Pending',
      d.noRecordingConsent?.signedName
        ? `${d.noRecordingConsent.signedName} (${d.noRecordingConsent.signedDate || ''})`
        : '',
      `${rep.percentage}%`,
      rep.missingFields.join('; '),
    ]
      .map(escapeCsv)
      .join(',');
  });

  return [headers.map(escapeCsv).join(','), ...rows].join('\n');
}
