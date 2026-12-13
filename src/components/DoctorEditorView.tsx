import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowLeft,
  Award,
  BedDouble,
  BookOpen,
  Building2,
  CalendarClock,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Coffee,
  Copy,
  ExternalLink,
  FolderUp,
  Hotel,
  Image as ImageIcon,
  Receipt,
  RefreshCw,
  Save,
  Share2,
  Shirt,
  ShieldCheck,
  Upload,
  User,
  Users,
  Utensils,
  UtensilsCrossed,
  VideoOff,
  Wrench,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  CandidacyLevel,
  DoctorOverride,
  DoctorProfile,
  RoommateStatus,
  RussamanoReservation,
  RussamanoServiceType,
  SocialPlatformKey,
  TShirtSize,
  YesNoPending,
} from '../types';
import {
  CANDIDACY_LEVELS,
  GSC_PHOTOS_DRIVE_URL,
  HAMPTON_BOOKING_URL,
  SOCIAL_PLATFORMS,
  XRAY_PRACTICAL_SLOTS,
  computeReimbursementTotals,
  formatMemberName,
  formatSocialUrl,
  getCompletionReport,
  getTierMeta,
  getXraySlotLabel,
  normalizeSocialHandle,
} from '../utils/doctorHelpers';
import { getDoctorPeerTeams, getLeaderPeerTeams, isPeerTeamLeader } from '../data/peerReviewTeams';
import {
  ALL_CERT_STEPS,
  CERT_PHASES,
  getDefaultCompletedSteps,
  getDoctorCompletedSteps,
} from '../data/certificationSteps';
import { SocialIcon } from './SocialIcons';
import { MediaUploadFolder } from './MediaUploadFolder';
import { CaseSubmissionHub } from './CaseSubmissionHub';
import { ReadingAssignmentView } from './ReadingAssignmentView';
import { CertificationGoalPlanner } from './CertificationGoalPlanner';
import { InstructorReimbursementHub } from './InstructorReimbursementHub';
import { NoRecordingConsentCard } from './NoRecordingConsentCard';

interface DoctorEditorViewProps {
  doctors: DoctorProfile[];
  selectedDoctorId: string;
  loggedInDoctorId?: string;
  currentUserName?: string;
  currentUserEmail?: string;
  isParticipantOnly?: boolean;
  isTeamLeaderUser?: boolean;
  allowedEditDoctorIds?: string[];
  mustCompleteBeforeLP?: boolean;
  canSwitchProfile?: boolean;
  initialCaseTab?: 'peer_review' | 'gsc_2027';
  focusCaseSectionKey?: number;
  focusSectionId?: string;
  focusSectionKey?: number;
  onSelectDoctorId: (id: string) => void;
  onSave: (id: string, patch: DoctorOverride) => Promise<void>;
  onBackToDirectory: () => void;
  onGoToLP?: () => void;
  onNotificationSent?: () => void;
}

const DRINK_PRESETS = [
  'Still Water',
  'Sparkling Water',
  'Black Coffee',
  'Coffee w/ Cream',
  'Green Tea',
  'Herbal Tea',
  'Electrolytes',
  'Kombucha',
];

const ALCOHOL_PRESETS = [
  'Red Wine',
  'White Wine',
  'Champagne / Prosecco',
  'Beer / IPA',
  'Light Beer',
  'Sake',
  'Whiskey / Bourbon',
  'Tequila',
  'Gin & Tonic',
  'Vodka Soda',
  'No Alcohol',
];

const DIETARY_PRESETS = [
  'None',
  'Gluten-Free',
  'Dairy-Free',
  'Vegetarian',
  'Vegan',
  'Pescatarian',
  'Nut Allergy',
  'Shellfish Allergy',
  'Low Carb / Keto',
];

const TSHIRT_SIZES: { value: TShirtSize; label: string }[] = [
  { value: 'None', label: 'No Extra Needed' },
  { value: 'XS', label: 'XS' },
  { value: 'S', label: 'S' },
  { value: 'M', label: 'M' },
  { value: 'L', label: 'L' },
  { value: 'XL', label: 'XL' },
  { value: '2XL', label: '2XL' },
  { value: '3XL', label: '3XL' },
];

const RUSSAMANO_OPTIONS: {
  value: RussamanoReservation;
  title: string;
  desc: string;
}[] = [
  {
    value: 'Not Needed',
    title: 'Not Needed',
    desc: 'I do not need to reserve a session',
  },
  {
    value: 'Feb 2nd',
    title: 'Reserve Tue, Feb 2nd (From 10:00 AM)',
    desc: 'Professional service starting 10:00 AM on Tuesday, Feb 2',
  },
  {
    value: 'Feb 3rd',
    title: 'Reserve Wed, Feb 3rd',
    desc: 'Professional service on Wednesday, Feb 3 (Daytime)',
  },
  {
    value: 'Both Feb 2nd & 3rd',
    title: 'Both Feb 2nd & 3rd',
    desc: 'Request reservation for both days',
  },
];

export const DoctorEditorView: React.FC<DoctorEditorViewProps> = ({
  doctors,
  selectedDoctorId,
  loggedInDoctorId,
  currentUserName,
  currentUserEmail,
  isParticipantOnly = false,
  isTeamLeaderUser = false,
  allowedEditDoctorIds,
  mustCompleteBeforeLP = false,
  canSwitchProfile = true,
  initialCaseTab,
  focusCaseSectionKey,
  focusSectionId,
  focusSectionKey,
  onSelectDoctorId,
  onSave,
  onBackToDirectory,
  onGoToLP,
  onNotificationSent,
}) => {
  const doctor = doctors.find((d) => d.id === selectedDoctorId) ?? doctors[0];
  const [form, setForm] = useState<DoctorProfile>(doctor);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'pending' | 'saving' | 'saved' | 'error'>('idle');
  const [lastSavedTime, setLastSavedTime] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [portraitError, setPortraitError] = useState(false);
  const [mediaCount, setMediaCount] = useState(0);
  const [highlightedSec, setHighlightedSec] = useState<string | null>(null);
  const [photoLightbox, setPhotoLightbox] = useState<{ url: string; title: string } | null>(null);
  const [localCaseTab, setLocalCaseTab] = useState<'peer_review' | 'gsc_2027' | undefined>(
    initialCaseTab
  );

  useEffect(() => {
    if (initialCaseTab) setLocalCaseTab(initialCaseTab);
  }, [initialCaseTab]);

  const dirtyRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlightRef = useRef(false);
  const queuedRef = useRef(false);
  const latestFormRef = useRef<DoctorProfile>(doctor);
  const latestDoctorRef = useRef<DoctorProfile>(doctor);
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;
  latestFormRef.current = form;
  latestDoctorRef.current = doctor;

  const buildPatch = useCallback((f: DoctorProfile, baseDoc: DoctorProfile): DoctorOverride => ({
    firstName: f.firstName.trim(),
    lastName: f.lastName.trim(),
    preferredNickname: (f.preferredNickname || '').trim(),
    certificateName: (f.certificateName || '').trim(),
    email: f.email.trim(),
    cellPhone: f.cellPhone.trim(),
    candidacyLevel: f.candidacyLevel,
    yearsPracticing: f.yearsPracticing.trim(),
    clinicName: f.clinicName.trim(),
    clinicAddress: f.clinicAddress.trim(),
    city: f.city.trim(),
    stateRegion: f.stateRegion.trim(),
    postalCode: f.postalCode.trim(),
    country: f.country.trim(),
    businessPhone: f.businessPhone.trim(),
    website: f.website.trim(),
    doctorPhotoUrl: f.doctorPhotoUrl.trim(),
    officePhotoUrl: f.officePhotoUrl.trim(),
    lat: Number(f.lat) || baseDoc.lat,
    lng: Number(f.lng) || baseDoc.lng,
    socialMedia: f.socialMedia,
    eventPreferences: f.eventPreferences,
    ...(f.completedCertSteps ? { completedCertSteps: f.completedCertSteps } : {}),
    ...(f.certSubmission ? { certSubmission: f.certSubmission } : {}),
    ...(f.certGoals ? { certGoals: f.certGoals } : {}),
    ...(f.noRecordingConsent ? { noRecordingConsent: f.noRecordingConsent } : {}),
  }), []);

  const executeAutoSave = useCallback(async () => {
    if (!dirtyRef.current) return;
    if (inFlightRef.current) {
      queuedRef.current = true;
      return;
    }
    inFlightRef.current = true;
    queuedRef.current = false;
    dirtyRef.current = false;
    setAutoSaveStatus('saving');
    try {
      const targetDoc = latestDoctorRef.current;
      const patch = buildPatch(latestFormRef.current, targetDoc);
      await onSaveRef.current(targetDoc.id, patch);
      setLastSavedTime(
        new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
      );
      setAutoSaveStatus('saved');
    } catch {
      dirtyRef.current = true;
      setAutoSaveStatus('error');
    } finally {
      inFlightRef.current = false;
      if (queuedRef.current || dirtyRef.current) {
        queuedRef.current = false;
        void executeAutoSave();
      }
    }
  }, [buildPatch]);

  const computeSectionCompletion = (d: DoctorProfile, filesCount: number) => {
    const personalDone =
      Boolean(d.firstName.trim()) &&
      Boolean(d.lastName.trim()) &&
      Boolean((d.preferredNickname || '').trim()) &&
      Boolean((d.certificateName || '').trim()) &&
      Boolean(d.email.trim());

    const businessDone =
      Boolean(d.clinicName.trim()) &&
      Boolean(d.clinicAddress.trim()) &&
      Boolean(d.businessPhone.trim()) &&
      Boolean(d.doctorPhotoUrl.trim()) &&
      Boolean(d.officePhotoUrl.trim());

    const socialDone = SOCIAL_PLATFORMS.every(
      (p) => d.socialMedia[p.key].optOut || Boolean(d.socialMedia[p.key].value.trim())
    );

    const ep = d.eventPreferences;
    const hotelDone = d.isInstructor
      ? true
      : ep.stayingAtHotel === 'No'
        ? Boolean((ep.alternateLodging || '').trim())
        : Boolean(ep.roomBooked) &&
          Boolean(
            ep.roommateStatus === 'Solo' ||
              ep.roommateStatus === 'Looking' ||
              (ep.roommateStatus === 'Matched' && Boolean(ep.roommateDoctorId))
          );
    const prefsDone =
      hotelDone &&
      Boolean(ep.preferredDrinks.trim()) &&
      Boolean(ep.dietaryRestrictions.trim()) &&
      Boolean(ep.thursdayDinnerRsvp) &&
      Boolean(ep.fridayDinnerRsvp) &&
      Boolean(ep.extraTShirtSize) &&
      Boolean(ep.hasGscCoordinator) &&
      Boolean(ep.buyExtraCoordinator) &&
      Boolean(ep.russamanoService) &&
      Boolean(ep.wantVertexSquare) &&
      Boolean(ep.wantStansHipCalipers);

    const casesDone =
      Boolean(
        d.caseSubmissions?.presentationCompletedOverride ||
          d.caseSubmissions?.peerReviewSets?.some((s) => s.gscRemoteStatus === 'presented_completed')
      ) && Boolean(d.caseSubmissions?.gsc2027Sets?.[0]?.submitted);

    const mediaDone = filesCount > 0;

    const readingDone = Boolean(
      d.readingAssignment?.january2027?.completed || d.readingAssignment?.december2026?.completed
    );

    const consentDone = Boolean(
      d.noRecordingConsent?.agreed && d.noRecordingConsent?.signedName?.trim()
    );

    return {
      'sec-personal': personalDone,
      'sec-business': businessDone,
      'sec-social': socialDone,
      'sec-preferences': prefsDone,
      'sec-case-uploads': casesDone,
      'sec-media-folder': mediaDone,
      'sec-reading': readingDone,
      'sec-recording-consent': consentDone,
    };
  };

  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>(() =>
    computeSectionCompletion(doctor, 0)
  );

  const toggleSectionCollapse = (secKey: string) => {
    setCollapsedSections((prev) => ({ ...prev, [secKey]: !prev[secKey] }));
  };

  const getParentSectionKey = (sectionId: string): string => {
    if (sectionId === 'sec-portrait' || sectionId === 'sec-office-photo') return 'sec-business';
    if (
      sectionId === 'sec-hotel' ||
      sectionId === 'sec-practical-slots' ||
      sectionId === 'sec-drinks' ||
      sectionId === 'sec-dietary' ||
      sectionId === 'sec-dinner' ||
      sectionId === 'sec-tshirt' ||
      sectionId === 'sec-russamano' ||
      sectionId === 'sec-equipment'
    ) {
      return 'sec-preferences';
    }
    return sectionId;
  };

  const jumpToSection = (sectionId: string) => {
    const parentKey = getParentSectionKey(sectionId);
    setCollapsedSections((prev) => ({ ...prev, [parentKey]: false }));
    setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedSec(sectionId);
      setTimeout(() => setHighlightedSec(null), 1800);
    }, 60);
  };

  useEffect(() => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    dirtyRef.current = false;
    queuedRef.current = false;
    setForm(doctor);
    setImgError(false);
    setPortraitError(false);
    setSavedBanner(false);
    setAutoSaveStatus('idle');
    setCollapsedSections(computeSectionCompletion(doctor, 0));
  }, [doctor.id]);

  // Deep-link jump directly to Section 5 X-Ray Case Uploads when triggered from notification/link
  useEffect(() => {
    if (!focusCaseSectionKey) return;
    setCollapsedSections((prev) => ({ ...prev, 'sec-case-uploads': false }));
    const t = setTimeout(() => {
      const el = document.getElementById('sec-case-uploads');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setHighlightedSec('sec-case-uploads');
        setTimeout(() => setHighlightedSec(null), 1800);
      }
    }, 120);
    return () => clearTimeout(t);
  }, [focusCaseSectionKey, doctor.id]);

  // Deep-link jump directly to a target section (e.g. sec-practical-slots, sec-russamano, sec-dinner)
  useEffect(() => {
    if (!focusSectionId || !focusSectionKey) return;
    const parentKey = getParentSectionKey(focusSectionId);
    setCollapsedSections((prev) => ({ ...prev, [parentKey]: false }));
    const t = setTimeout(() => {
      const el = document.getElementById(focusSectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedSec(focusSectionId);
        setTimeout(() => setHighlightedSec(null), 2200);
      }
    }, 140);
    return () => clearTimeout(t);
  }, [focusSectionId, focusSectionKey, doctor.id]);

  // Debounced auto-save 800ms after any user edit
  useEffect(() => {
    if (!dirtyRef.current) return;
    setAutoSaveStatus('pending');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      void executeAutoSave();
    }, 800);
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [form, executeAutoSave]);

  // Flush pending auto-save on unmount
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      if (dirtyRef.current) {
        const targetDoc = latestDoctorRef.current;
        const patch = buildPatch(latestFormRef.current, targetDoc);
        dirtyRef.current = false;
        void onSaveRef.current(targetDoc.id, patch);
      }
    };
  }, [buildPatch]);

  const flushAndRun = async (action: () => void) => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (dirtyRef.current) {
      await executeAutoSave();
    }
    action();
  };

  const sectionStatus = computeSectionCompletion(form, mediaCount);

  const completion = getCompletionReport(form);
  const tier = getTierMeta(form);
  const switchableDoctors =
    allowedEditDoctorIds && allowedEditDoctorIds.length > 0
      ? doctors.filter((d) => allowedEditDoctorIds.includes(d.id))
      : doctors;
  const editingOwnProfile = !loggedInDoctorId || doctor.id === loggedInDoctorId;
  const editingLeaderTeam = !form.isInstructor ? getLeaderPeerTeams(form.id)[0] : null;
  const directLink = `${window.location.origin}${window.location.pathname}#/edit/${doctor.id}`;

  const updateField = <K extends keyof DoctorProfile>(key: K, value: DoctorProfile[K]) => {
    dirtyRef.current = true;
    setForm((prev) => ({ ...prev, [key]: value }));
    setSavedBanner(false);
  };

  const updateSocial = (
    platform: SocialPlatformKey,
    patch: Partial<{ value: string; optOut: boolean }>
  ) => {
    dirtyRef.current = true;
    setForm((prev) => ({
      ...prev,
      socialMedia: {
        ...prev.socialMedia,
        [platform]: {
          ...prev.socialMedia[platform],
          ...patch,
        },
      },
    }));
    setSavedBanner(false);
  };

  const updatePref = <K extends keyof DoctorProfile['eventPreferences']>(
    key: K,
    value: DoctorProfile['eventPreferences'][K]
  ) => {
    dirtyRef.current = true;
    setForm((prev) => ({
      ...prev,
      eventPreferences: {
        ...prev.eventPreferences,
        [key]: value,
      },
    }));
    setSavedBanner(false);
  };

  const toggleChip = (field: 'preferredDrinks' | 'dietaryRestrictions', chip: string) => {
    const current = form.eventPreferences[field].trim();
    if (chip === 'None') {
      updatePref(field, 'None');
      return;
    }
    const items = current
      ? current
          .split(',')
          .map((s) => s.trim())
          .filter((s) => s && s !== 'None')
      : [];
    const exists = items.some((i) => i.toLowerCase() === chip.toLowerCase());
    const next = exists
      ? items.filter((i) => i.toLowerCase() !== chip.toLowerCase())
      : [...items, chip];
    updatePref(field, next.join(', '));
  };

  const handlePhotoUpload = (
    field: 'doctorPhotoUrl' | 'officePhotoUrl',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (field === 'doctorPhotoUrl') setPortraitError(false);
        else setImgError(false);
        updateField(field, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleCertStep = (stepId: string) => {
    const current = new Set(getDoctorCompletedSteps(form));
    if (current.has(stepId)) current.delete(stepId);
    else current.add(stepId);
    const ordered = ALL_CERT_STEPS.map((s) => s.id).filter((id) => current.has(id));
    updateField('completedCertSteps', ordered);
  };

  const handleResetCertToLevel = (lvl: CandidacyLevel) => {
    updateField('completedCertSteps', getDefaultCompletedSteps(lvl));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    setSaving(true);
    setAutoSaveStatus('saving');
    dirtyRef.current = false;
    try {
      const patch = buildPatch(form, doctor);
      await onSave(doctor.id, patch);
      setSavedBanner(true);
      setLastSavedTime(
        new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
      );
      setAutoSaveStatus('saved');
      // Auto-collapse completed sections after saving
      setCollapsedSections(computeSectionCompletion(form, mediaCount));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      dirtyRef.current = true;
      setAutoSaveStatus('error');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyDirectLink = async () => {
    try {
      await navigator.clipboard.writeText(directLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      {/* Mandatory Participant Completion Gate Banner (Before Entering Event LP) */}
      {mustCompleteBeforeLP && (
        <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-extrabold text-amber-950">
                Complete Your Profile to Enter the GSC 2027 Portal
              </p>
              <p className="text-xs text-amber-900 mt-0.5 leading-relaxed">
                All participants must fill out all required information — including your{' '}
                <strong>Nickname</strong>, <strong>Official Name for Certificate</strong>, photos,
                social media (or N/A), drinks, dietary, dinner RSVP, and equipment — before entering
                the Event Landing Page (LP) and Certification Chart.{' '}
                <strong>All edits auto-save automatically.</strong>
              </p>
            </div>
          </div>
          <span className="px-3 py-1.5 rounded-full bg-amber-600 text-white text-xs font-extrabold shrink-0">
            {completion.missingFields.length} item{completion.missingFields.length !== 1 ? 's' : ''}{' '}
            remaining
          </span>
        </div>
      )}

      {/* Top Navigation & Doctor Switcher Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {!isParticipantOnly ? (
            <button
              type="button"
              onClick={onBackToDirectory}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-navy-900"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Doctor Directory
            </button>
          ) : !mustCompleteBeforeLP && onGoToLP ? (
            <button
              type="button"
              onClick={onGoToLP}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Enter GSC 2027 Event Page (LP)
            </button>
          ) : (
            <span className="text-xs font-bold text-amber-800">
              Complete 100% of your profile below to unlock Event LP
            </span>
          )}

          <button
            type="button"
            onClick={handleCopyDirectLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-navy-50 hover:bg-navy-100 text-navy-800 text-xs font-semibold transition-colors"
          >
            {copiedLink ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {copiedLink ? 'Direct Link Copied!' : 'Copy Personal Edit Link'}
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-gold-600">
              Individual Doctor Self-Service Portal
            </span>
            <div className="flex flex-wrap items-center gap-2 mt-0.5">
              <h1 className="text-2xl font-bold text-navy-900">
                {formatMemberName(form)}
              </h1>
              {editingLeaderTeam && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-extrabold whitespace-nowrap shadow-xs">
                  ★ Team Leader · Group {editingLeaderTeam.teamNumber}
                </span>
              )}
              {isTeamLeaderUser && !editingOwnProfile && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-900 border border-indigo-200 text-[11px] font-bold whitespace-nowrap">
                  Supporting Teammate
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">{tier.label}</p>
          </div>

          {canSwitchProfile && switchableDoctors.length > 1 && (
            <div className="sm:w-72">
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                {isTeamLeaderUser ? 'Switch Between My Peer Group Members' : 'Switch Doctor Profile'}
              </label>
              <select
                value={doctor.id}
                onChange={(e) => {
                  const nextId = e.target.value;
                  void flushAndRun(() => onSelectDoctorId(nextId));
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-500 focus:bg-white"
              >
                {switchableDoctors.map((d) => {
                  const rep = getCompletionReport(d);
                  const isSelfOption = loggedInDoctorId === d.id;
                  const isRedLeader = !d.isInstructor && isPeerTeamLeader(d.id);
                  return (
                    <option key={d.id} value={d.id}>
                      {d.isInstructor ? '★ ' : isRedLeader ? '♦ ' : ''}
                      {formatMemberName(d)}
                      {isSelfOption ? ' (You)' : ''} ({rep.percentage}%)
                    </option>
                  );
                })}
              </select>
            </div>
          )}
        </div>

        {/* Dedicated Team Leader Group Support Switcher */}
        {isTeamLeaderUser && switchableDoctors.length > 1 && (() => {
          const leaderTeams = loggedInDoctorId ? getDoctorPeerTeams(loggedInDoctorId) : [];
          const primaryGroup = leaderTeams[0];
          return (
            <div className="rounded-2xl border-2 border-rose-200 bg-gradient-to-r from-rose-50/80 via-white to-amber-50/50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[10.5px] font-extrabold uppercase tracking-wider whitespace-nowrap">
                    ★ Team Leader Access
                  </span>
                  <h2 className="text-sm font-extrabold text-navy-950">
                    {primaryGroup ? `${primaryGroup.name} — Member Support` : 'Your Peer Team — Member Support'}
                  </h2>
                </div>
                <span className="text-[11px] font-semibold text-slate-600">
                  Click any teammate to open their Edit screen &amp; help complete missing items
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {switchableDoctors.map((member) => {
                  const rep = getCompletionReport(member);
                  const isActive = member.id === doctor.id;
                  const isSelfCard = member.id === loggedInDoctorId;
                  const isMemberLeader = isPeerTeamLeader(member.id);
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => {
                        if (!isActive) {
                          void flushAndRun(() => onSelectDoctorId(member.id));
                        }
                      }}
                      className={`p-3 rounded-xl border-2 text-left transition-all flex items-center gap-2.5 ${
                        isActive
                          ? 'bg-navy-900 text-white border-navy-900 shadow-sm'
                          : 'bg-white text-navy-950 border-slate-200 hover:border-rose-400 hover:bg-rose-50/40'
                      }`}
                    >
                      {member.doctorPhotoUrl ? (
                        <img
                          src={member.doctorPhotoUrl}
                          alt={formatMemberName(member)}
                          className="w-9 h-9 rounded-full object-cover object-top border border-white/60 shrink-0"
                        />
                      ) : (
                        <span
                          className={`w-9 h-9 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                            isActive ? 'bg-white/20 text-white' : 'bg-navy-100 text-navy-800'
                          }`}
                        >
                          {member.firstName[0]}
                          {member.lastName[0]}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold leading-tight">
                          {formatMemberName(member)}
                          {isSelfCard ? ' (You)' : ''}
                        </p>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9.5px] font-extrabold ${
                              rep.isComplete
                                ? isActive
                                  ? 'bg-emerald-500 text-white'
                                  : 'bg-emerald-100 text-emerald-800'
                                : isActive
                                  ? 'bg-gold-500 text-navy-950'
                                  : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {rep.percentage}%
                          </span>
                          {isMemberLeader && (
                            <span
                              className={`text-[9.5px] font-bold ${
                                isActive ? 'text-rose-300' : 'text-rose-700'
                              }`}
                            >
                              ★ Leader
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Enhanced Individual Doctor Incomplete Work Progress Bar */}
        <div className="pt-3 border-t border-slate-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {completion.isComplete ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              )}
              <div>
                <span className="text-sm font-extrabold text-navy-950">
                  {completion.isComplete
                    ? 'All Required Work Completed!'
                    : `${completion.missingFields.length} Incomplete Item${
                        completion.missingFields.length > 1 ? 's' : ''
                      } Remaining`}
                </span>
                <span className="text-xs text-slate-500 ml-2">
                  ({completion.completedCount} of {completion.totalCount} completed)
                </span>
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                completion.isComplete
                  ? 'bg-emerald-100 text-emerald-800'
                  : completion.percentage >= 60
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-rose-100 text-rose-800'
              }`}
            >
              {completion.percentage}% Complete
            </span>
          </div>

          {/* Segmented Visual Progress Bar */}
          <div className="grid grid-cols-14 gap-1" style={{ gridTemplateColumns: `repeat(${completion.totalCount}, minmax(0, 1fr))` }}>
            {completion.checks.map((chk) => (
              <button
                key={chk.key}
                type="button"
                onClick={() => jumpToSection(chk.sectionId)}
                title={`${chk.label}: ${chk.ok ? 'Completed ✓' : 'Incomplete — click to jump'}`}
                className={`h-3 rounded-full transition-all hover:scale-y-125 ${
                  chk.ok
                    ? 'bg-emerald-500'
                    : 'bg-amber-200 border border-amber-400 hover:bg-amber-300'
                }`}
              />
            ))}
          </div>

          {/* Clickable Incomplete Items Action List */}
          {!completion.isComplete && (
            <div className="rounded-xl bg-amber-50/80 border border-amber-200/90 p-3 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
                Incomplete Work — Click Any Item to Jump Straight to It:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {completion.checks
                  .filter((c) => !c.ok)
                  .map((chk) => (
                    <button
                      key={chk.key}
                      type="button"
                      onClick={() => jumpToSection(chk.sectionId)}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 text-amber-950 border border-amber-300 text-[11px] font-semibold inline-flex items-center gap-1 shadow-xs transition-colors"
                    >
                      <span>{chk.label}</span>
                      <ArrowDownRight className="w-3 h-3 text-amber-600" />
                    </button>
                  ))}
              </div>
            </div>
          )}

          {/* Quick Jump Links: Clinical X-Ray Case Uploads & Photo/Video Folder */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
            <span className="text-slate-500">
              Media Folder: <strong className="text-navy-900">{mediaCount} file(s)</strong> uploaded
            </span>
            <button
              type="button"
              onClick={() => jumpToSection('sec-media-folder')}
              className="inline-flex items-center gap-1.5 font-bold text-navy-800 hover:text-gold-600"
            >
              <FolderUp className="w-3.5 h-3.5 text-gold-600" />
              Photo &amp; Video Folder →
            </button>
          </div>
        </div>
      </div>

      {/* UNIFIED PRE-COURSE ASSIGNMENTS HUB FOR GSC 2027 */}
      {(() => {
        const readingDone = Boolean(
          doctor.readingAssignment?.january2027?.completed ||
            doctor.readingAssignment?.december2026?.completed
        );
        const readingDate =
          doctor.readingAssignment?.january2027?.signedDate ||
          doctor.readingAssignment?.december2026?.signedDate ||
          '';
        const listenedChaptersCount = (doctor.readingAssignment?.listenedChapters || []).length;
        const readingHasDraft = Boolean(
          (doctor.readingAssignment?.january2027?.discovered ||
            doctor.readingAssignment?.december2026?.discovered ||
            '').trim()
        );
        const readingPct = readingDone
          ? 100
          : Math.min(90, Math.round((listenedChaptersCount / 7) * 70) + (readingHasDraft ? 20 : 0));

        const gscSet = doctor.caseSubmissions?.gsc2027Sets?.[0];
        const gscHasPre = Boolean(
          gscSet && Object.keys(gscSet.files || {}).some((k) => k.startsWith('pre'))
        );
        const gscHasPost = Boolean(
          gscSet && Object.keys(gscSet.files || {}).some((k) => k.startsWith('post'))
        );
        const gscHasFiles = gscHasPre && gscHasPost;
        const gscCaseDone = Boolean(gscSet?.submitted || gscHasFiles);
        const gscCasePct = gscCaseDone ? 100 : gscHasPre || gscHasPost ? 50 : 0;

        const peerSets = doctor.caseSubmissions?.peerReviewSets || [];
        const peerPresentedDone = Boolean(
          doctor.caseSubmissions?.presentationCompletedOverride ||
            (doctor.casePresentedSessions || []).length > 0 ||
            peerSets.some((s) => s.gscRemoteStatus === 'presented_completed')
        );
        const peerReviewedInGroup = peerSets.some(
          (s) => s.peerGroupStatus === 'reviewed_approved' || s.gscRemoteStatus === 'scheduled_remote'
        );
        const peerPct = peerPresentedDone
          ? 100
          : peerReviewedInGroup
            ? 70
            : peerSets.length > 0
              ? 35
              : 0;

        const certReqStatus = doctor.gsc2027Requirement?.status;
        const certReqDone = certReqStatus === 'Qualified' || certReqStatus === 'Exempt';
        const certStepsCompleted = new Set(getDoctorCompletedSteps(form));
        const activePhaseKey =
          form.candidacyLevel === 'Board Cert Candidacy'
            ? 'board'
            : form.candidacyLevel === 'Level 3 Candidacy'
              ? 'level3'
              : form.candidacyLevel === 'Level 2 Candidacy'
                ? 'level2'
                : 'level1';
        const activePhase = CERT_PHASES.find((p) => p.id === activePhaseKey);
        const phaseSteps = activePhase
          ? ALL_CERT_STEPS.filter((s) => s.phase === activePhase.id)
          : [];
        const phaseDoneCount = phaseSteps.filter((s) => certStepsCompleted.has(s.id)).length;
        const certReqPct = certReqDone
          ? 100
          : certReqStatus === 'In Review'
            ? Math.max(75, phaseSteps.length > 0 ? Math.round((phaseDoneCount / phaseSteps.length) * 100) : 75)
            : phaseSteps.length > 0
              ? Math.round((phaseDoneCount / phaseSteps.length) * 100)
              : 0;

        const consentAgreed = Boolean(form.noRecordingConsent?.agreed);
        const consentHasName = Boolean(form.noRecordingConsent?.signedName?.trim());
        const consentDone = consentAgreed && consentHasName;
        const consentPct = consentDone ? 100 : consentAgreed || consentHasName ? 50 : 0;

        const hasPeerTeam = getDoctorPeerTeams(doctor.id).length > 0;
        const slotsPicked = Math.min(3, (form.eventPreferences.xrayPracticalTop3 || []).length);
        const leadersPicked = Math.min(2, (form.eventPreferences.adjustmentGroupLeaders || []).length);
        const practicalDone =
          slotsPicked === 3 && (!hasPeerTeam || leadersPicked === 2);
        const practicalTotal = hasPeerTeam ? 5 : 3;
        const practicalCompleted = slotsPicked + (hasPeerTeam ? leadersPicked : 0);
        const practicalPct = practicalDone
          ? 100
          : Math.round((practicalCompleted / practicalTotal) * 100);

        const assignments = [
          {
            id: 'recording_consent',
            title: 'No-Recording & Confidentiality Consent',
            subtitle: 'Mandatory agreement prohibiting any audio, video, screen, or AI recording',
            due: 'Required Before Course',
            done: consentDone,
            pct: consentPct,
            statusLabel: consentDone
              ? `Signed ✓ (${form.noRecordingConsent?.signedDate || ''})`
              : 'Signature Needed',
            onOpen: () => jumpToSection('sec-recording-consent'),
          },
          {
            id: 'reading',
            title: 'Reading or Listening Assignment',
            subtitle: '“Integrity: Without It, Nothing Works” — Read or listen, write discovery & sign off',
            due: 'Due 1/15/2027',
            done: readingDone,
            pct: readingPct,
            statusLabel: readingDone ? `Signed Off ✓${readingDate ? ` (${readingDate})` : ''}` : 'Pending',
            onOpen: () => jumpToSection('sec-reading'),
          },
          {
            id: 'gsc2027_case',
            title: 'Official GSC 2027 X-Ray Case',
            subtitle: 'Upload 1 Pre & Post X-ray set + short case history & questions',
            due: 'Due 1/15/2027',
            done: gscCaseDone,
            pct: gscCasePct,
            statusLabel: gscCaseDone ? '1/1 Set Ready ✓' : gscCasePct > 0 ? 'Partial Upload' : '0/1 Uploaded',
            onOpen: () => {
              setLocalCaseTab('gsc_2027');
              jumpToSection('sec-case-uploads');
            },
          },
          {
            id: 'peer_review',
            title: 'Peer Review Case Presentation',
            subtitle: 'Review in Peer Team first & present once on a GSC Remote Session',
            due: 'Due 1/20/2027',
            done: peerPresentedDone,
            pct: peerPct,
            statusLabel: peerPresentedDone
              ? 'Presented ✓'
              : peerReviewedInGroup
                ? 'Group Reviewed'
                : peerSets.length > 0
                  ? 'Uploaded — Pending Review'
                  : 'Action Needed',
            onOpen: () => {
              setLocalCaseTab('peer_review');
              jumpToSection('sec-case-uploads');
            },
          },
          {
            id: 'cert_req',
            title: 'NUCCA Certification Requirement',
            subtitle:
              doctor.gsc2027Requirement?.detail ||
              'Pass 1 candidacy level (or 5 sets for Board Cert Candidates)',
            due: 'Due 1/15/2027',
            done: certReqDone,
            pct: certReqPct,
            statusLabel:
              doctor.gsc2027Requirement?.summary ||
              (certReqDone ? 'Qualified ✓' : `${certReqPct}% of current level`),
            onOpen: () => jumpToSection('sec-personal'),
          },
          {
            id: 'practical_slots',
            title: 'X-Ray Practical Slots & Group Leaders',
            subtitle: 'Pick Top 3 1-hr X-ray slots (FCFS) + 2 Group Leaders for pre-class practice',
            due: 'First Come First Served',
            done: practicalDone,
            pct: practicalPct,
            statusLabel: form.eventPreferences.xrayPracticalAssignedSlot
              ? `Assigned: ${getXraySlotLabel(form.eventPreferences.xrayPracticalAssignedSlot)}`
              : `${slotsPicked}/3 slots · ${leadersPicked}/2 leaders`,
            onOpen: () => jumpToSection('sec-practical-slots'),
          },
          {
            id: 'profile_logistics',
            title: 'Profile, Hotel Room & Dinner RSVP',
            subtitle: 'Nickname, certificate name, photos, SNS, room/roommate, meals & tools',
            due: 'Before Course',
            done: completion.isComplete,
            pct: completion.percentage,
            statusLabel: completion.isComplete
              ? '100% Complete ✓'
              : `${completion.percentage}% (${completion.missingFields.length} left)`,
            onOpen: () => {
              const firstMissing = completion.checks.find((c) => !c.ok);
              jumpToSection(firstMissing ? firstMissing.sectionId : 'sec-preferences');
            },
          },
        ];

        const doneCount = assignments.filter((a) => a.done).length;
        const overallReqPct = Math.round(
          assignments.reduce((sum, a) => sum + a.pct, 0) / assignments.length
        );

        return (
          <div className="bg-white rounded-2xl border-2 border-navy-900/15 shadow-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-navy-900 text-gold-300 flex items-center justify-center shrink-0">
                  <ClipboardCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-navy-950">
                    GSC 2027 Pre-Course Assignments
                  </h2>
                  <p className="text-xs text-slate-500">
                    All required pre-course deliverables for {formatMemberName(form)} — click any
                    assignment to jump right to it.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-extrabold whitespace-nowrap ${
                    doneCount === assignments.length
                      ? 'bg-emerald-100 text-emerald-800'
                      : overallReqPct >= 60
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {overallReqPct}% Ready
                </span>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-extrabold whitespace-nowrap ${
                    doneCount === assignments.length
                      ? 'bg-emerald-600 text-white'
                      : 'bg-navy-900 text-gold-300'
                  }`}
                >
                  {doneCount} / {assignments.length} Completed
                </span>
              </div>
            </div>

            {/* Overall Pre-Course Requirements Progress Bar (Continuous + Clickable Segments) */}
            <div className="rounded-xl bg-slate-50/90 border border-slate-200/80 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-extrabold text-navy-950">
                  Pre-Course Requirements Progress
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  {doneCount === assignments.length
                    ? 'All GSC 2027 pre-course requirements met! ✓'
                    : `${assignments.length - doneCount} requirement${
                        assignments.length - doneCount !== 1 ? 's' : ''
                      } still in progress — click any bar segment to jump`}
                </span>
              </div>

              {/* Overall Continuous Bar */}
              <div className="w-full h-2.5 bg-slate-200/90 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    doneCount === assignments.length
                      ? 'bg-emerald-500'
                      : overallReqPct >= 60
                        ? 'bg-gold-500'
                        : 'bg-rose-500'
                  }`}
                  style={{ width: `${overallReqPct}%` }}
                />
              </div>

              {/* Clickable 7-Segment Requirement Bar */}
              <div
                className="grid gap-1.5"
                style={{ gridTemplateColumns: `repeat(${assignments.length}, minmax(0, 1fr))` }}
              >
                {assignments.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onOpen}
                    title={`${item.title}: ${item.pct}% (${item.statusLabel}) — click to open`}
                    className="group text-left space-y-1 focus:outline-none"
                  >
                    <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          item.done
                            ? 'bg-emerald-500'
                            : item.pct > 0
                              ? 'bg-gold-500'
                              : 'bg-rose-300'
                        }`}
                        style={{ width: `${Math.max(item.pct, item.done ? 100 : 12)}%` }}
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {assignments.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onOpen}
                  className={`text-left p-3.5 rounded-xl border-2 transition-all flex flex-col justify-between gap-2.5 hover:shadow-sm ${
                    item.done
                      ? 'bg-emerald-50/50 border-emerald-200 hover:border-emerald-400'
                      : 'bg-slate-50/60 border-slate-200 hover:border-gold-400 hover:bg-white'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold whitespace-nowrap ${
                          item.done
                            ? 'bg-emerald-600 text-white'
                            : 'bg-rose-100 text-rose-800 border border-rose-200'
                        }`}
                      >
                        {item.due}
                      </span>
                      {item.done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <ArrowDownRight className="w-4 h-4 text-gold-600 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs font-extrabold text-navy-950 leading-snug pt-0.5">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-600 leading-snug">{item.subtitle}</p>
                  </div>

                  {/* Per-Requirement Mini Progress Bar + Status */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-200/70">
                    <div className="w-full h-1.5 bg-slate-200/90 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          item.done
                            ? 'bg-emerald-500'
                            : item.pct >= 50
                              ? 'bg-gold-500'
                              : item.pct > 0
                                ? 'bg-amber-400'
                                : 'bg-rose-300'
                        }`}
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[10.5px]">
                      <span
                        className={`font-bold leading-snug ${
                          item.done ? 'text-emerald-800' : 'text-amber-800'
                        }`}
                      >
                        {item.statusLabel}
                      </span>
                      <span
                        className={`font-extrabold shrink-0 whitespace-nowrap ${
                          item.done ? 'text-emerald-700' : 'text-navy-800'
                        }`}
                      >
                        {item.pct}% · Open →
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        );
      })()}

      {savedBanner && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center justify-between gap-3 text-emerald-900 shadow-sm">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <p className="text-sm font-bold">Profile Updated Successfully</p>
              <p className="text-xs text-emerald-700">
                Your changes are live on the GSC 2027 Directory, Map, and Admin Dashboard.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={isParticipantOnly && onGoToLP ? onGoToLP : onBackToDirectory}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
          >
            {isParticipantOnly ? 'Enter Event Page (LP) →' : 'View Directory'}
          </button>
        </div>
      )}

      {(doctor.credential === 'GSC Instructor' || doctor.credential === 'GSC Director') && (() => {
        const receipts = doctor.reimbursementReceipts || [];
        const rTotals = computeReimbursementTotals(receipts);
        return (
          <section
            id="sec-reimbursements"
            className={`bg-white rounded-2xl border-2 border-gold-300/90 shadow-card p-6 transition-all ${
              collapsedSections['sec-reimbursements'] ? '' : 'space-y-5'
            }`}
          >
            <button
              type="button"
              onClick={() => toggleSectionCollapse('sec-reimbursements')}
              className={`w-full flex items-center justify-between gap-3 text-left ${
                collapsedSections['sec-reimbursements'] ? '' : 'border-b border-slate-100 pb-3.5'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-navy-900 text-gold-300 flex items-center justify-center shrink-0">
                  <Receipt className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-navy-950">
                      Instructor Expense Reimbursements (GSC Agreement)
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-gold-100 text-gold-900 border border-gold-300 text-[10px] font-extrabold uppercase">
                      Instructors Only
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Hotel booked by GSC (Tue–Sun · no need to book) · Upload Airfare (cap $500),
                    Transportation (cap $300), or Approved Course Supply receipts
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-extrabold">
                  {receipts.length} {receipts.length === 1 ? 'Receipt' : 'Receipts'} · $
                  {rTotals.totalReimbursable.toFixed(2)}
                </span>
                {collapsedSections['sec-reimbursements'] ? (
                  <ChevronDown className="w-4.5 h-4.5 text-slate-400" />
                ) : (
                  <ChevronUp className="w-4.5 h-4.5 text-slate-400" />
                )}
              </div>
            </button>

            {!collapsedSections['sec-reimbursements'] && (
              <InstructorReimbursementHub
                doctor={doctor}
                receipts={receipts}
                onSaveReceipts={async (next) => {
                  await onSave(doctor.id, { reimbursementReceipts: next });
                }}
              />
            )}
          </section>
        );
      })()}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* SECTION 1: PERSONAL INFO & CANDIDACY LEVEL */}
        <section
          id="sec-personal"
          className={`bg-white rounded-2xl border shadow-card p-6 transition-all ${
            collapsedSections['sec-personal'] ? '' : 'space-y-5'
          } ${
            highlightedSec === 'sec-personal'
              ? 'border-gold-500 ring-4 ring-gold-200/70'
              : 'border-slate-200/80'
          }`}
        >
          <button
            type="button"
            onClick={() => toggleSectionCollapse('sec-personal')}
            className={`w-full flex items-center justify-between gap-3 text-left ${
              collapsedSections['sec-personal'] ? '' : 'border-b border-slate-100 pb-3.5'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-800 flex items-center justify-center shrink-0">
                <User className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-navy-900">
                  1. Personal Info, Candidacy Level &amp; Certification Goals
                </h2>
                <p className="text-xs text-slate-500 leading-snug">
                  {collapsedSections['sec-personal']
                    ? `${formatMemberName(form)} · Nickname: ${form.preferredNickname || '—'} · ${form.candidacyLevel}`
                    : 'Verify your contact details, nickname, certificate name, and certification target dates'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {sectionStatus['sec-personal'] ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Completed
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                  Action Needed
                </span>
              )}
              {collapsedSections['sec-personal'] ? (
                <ChevronDown className="w-4.5 h-4.5 text-slate-400" />
              ) : (
                <ChevronUp className="w-4.5 h-4.5 text-slate-400" />
              )}
            </div>
          </button>

          {!collapsedSections['sec-personal'] && (
          <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-navy-800 mb-1">First Name</label>
              <input
                type="text"
                value={form.firstName}
                onChange={(e) => updateField('firstName', e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-navy-800 mb-1">Last Name</label>
              <input
                type="text"
                value={form.lastName}
                onChange={(e) => updateField('lastName', e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-navy-800 mb-1">
                Nickname (What you want to be called) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.preferredNickname || ''}
                onChange={(e) => updateField('preferredNickname', e.target.value)}
                placeholder="e.g. Marcy, Dr. Stan, Daiki, Nate (for name badge)"
                className="w-full rounded-xl border border-gold-300 bg-gold-50/20 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-navy-800 mb-1">
                Official Name for Certificate <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.certificateName || ''}
                onChange={(e) => updateField('certificateName', e.target.value)}
                placeholder={`e.g. Dr. ${form.firstName} ${form.lastName}, DC`}
                className="w-full rounded-xl border border-gold-300 bg-gold-50/20 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500 focus:bg-white"
              />
              <p className="text-[10.5px] text-slate-500 mt-1">
                Printed exactly as entered on your official GSC 2027 Certificate of Completion.
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-navy-800 mb-1">
                Personal / Primary Email
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-navy-800 mb-1">Cell Phone</label>
              <input
                type="text"
                value={form.cellPhone}
                onChange={(e) => updateField('cellPhone', e.target.value)}
                placeholder="e.g. (555) 123-4567"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-navy-800 mb-1">
                Current NUCCA Candidacy Level
              </label>
              <select
                value={form.candidacyLevel}
                onChange={(e) => updateField('candidacyLevel', e.target.value as CandidacyLevel)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-navy-900 bg-white focus:outline-none focus:ring-2 focus:ring-navy-500"
              >
                {CANDIDACY_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-navy-800 mb-1">
                Years Practicing
              </label>
              <input
                type="text"
                value={form.yearsPracticing}
                onChange={(e) => updateField('yearsPracticing', e.target.value)}
                placeholder="e.g. 15"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
              />
            </div>
          </div>

          {/* NUCCA Certification Steps Progress Checklist (Syncs with Gantt Chart) */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-gold-600" />
                <span className="text-xs font-bold text-navy-900">
                  NUCCA Certification Steps Completed (Updates Certification Gantt Chart)
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleResetCertToLevel(form.candidacyLevel)}
                className="text-[11px] font-semibold text-navy-700 hover:underline"
              >
                Auto-fill for {form.candidacyLevel}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {CERT_PHASES.map((phase) => {
                const doneSet = getDoctorCompletedSteps(form);
                return (
                  <div
                    key={phase.id}
                    className={`rounded-xl border p-3 space-y-2 ${phase.softBg} ${phase.softBorder}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-[11px] font-extrabold ${phase.textColor}`}>
                        {phase.title}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500">
                        {phase.steps.filter((s) => doneSet.has(s.id)).length}/{phase.steps.length}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {phase.steps.map((step) => {
                        const checked = doneSet.has(step.id);
                        return (
                          <label
                            key={step.id}
                            className="flex items-start gap-2 text-[11px] text-navy-900 cursor-pointer select-none"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleCertStep(step.id)}
                              className="mt-0.5 rounded border-slate-300 text-navy-900 focus:ring-navy-500"
                            />
                            <span className={checked ? 'font-semibold' : 'text-slate-600'}>
                              {step.label}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Latest X-Ray Submission Status (Syncs with Gantt Chart) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div>
                <label className="block text-[11px] font-semibold text-navy-800 mb-1">
                  Last X-Ray Submission Date
                </label>
                <input
                  type="date"
                  value={form.certSubmission?.lastSubmissionDate || ''}
                  onChange={(e) =>
                    updateField('certSubmission', {
                      ...(form.certSubmission ?? {}),
                      lastSubmissionDate: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-navy-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-navy-800 mb-1">
                  Last Submission Result / Status
                </label>
                <select
                  value={form.certSubmission?.lastSubmissionResult || ''}
                  onChange={(e) =>
                    updateField('certSubmission', {
                      ...(form.certSubmission ?? {}),
                      lastSubmissionResult: e.target.value as 'PASS' | 'NO PASS' | 'In Review' | 'OK' | '',
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-navy-500"
                >
                  <option value="">No submission yet</option>
                  <option value="In Review">In Review (Request Sent)</option>
                  <option value="PASS">PASS</option>
                  <option value="NO PASS">NO PASS</option>
                  <option value="OK">OK</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-navy-800 mb-1">
                  Submission Details / Reviewer
                </label>
                <input
                  type="text"
                  value={form.certSubmission?.lastSubmissionDetail || ''}
                  onChange={(e) =>
                    updateField('certSubmission', {
                      ...(form.certSubmission ?? {}),
                      lastSubmissionDetail: e.target.value,
                    })
                  }
                  placeholder="e.g. L3 2nd Set · Dr. Ishiyama"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-navy-500"
                />
              </div>
            </div>

            {/* Certification Goal Setting & Auto-Suggested Set Schedule */}
            <div className="pt-3">
              <CertificationGoalPlanner
                doctor={form}
                goals={form.certGoals || {}}
                onChange={(nextGoals) => updateField('certGoals', nextGoals)}
              />
            </div>
          </div>
          </div>
          )}
        </section>

        {/* SECTION 2: BUSINESS INFO & OFFICE PHOTO */}
        <section
          id="sec-business"
          className={`bg-white rounded-2xl border shadow-card p-6 transition-all ${
            collapsedSections['sec-business'] ? '' : 'space-y-5'
          } ${
            highlightedSec === 'sec-business'
              ? 'border-gold-500 ring-4 ring-gold-200/70'
              : 'border-slate-200/80'
          }`}
        >
          <button
            type="button"
            onClick={() => toggleSectionCollapse('sec-business')}
            className={`w-full flex items-center justify-between gap-3 text-left ${
              collapsedSections['sec-business'] ? '' : 'border-b border-slate-100 pb-3.5'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-800 flex items-center justify-center shrink-0">
                <Building2 className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-navy-900">
                  2. Business / Clinic Info &amp; Photos
                </h2>
                <p className="text-xs text-slate-500 leading-snug">
                  {collapsedSections['sec-business']
                    ? `${form.clinicName || 'Clinic'} · ${form.city}, ${form.stateRegion}`
                    : 'Verify your clinic details, official portrait, and office photo (click photos to inspect full size)'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {sectionStatus['sec-business'] ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Completed
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                  Action Needed
                </span>
              )}
              {collapsedSections['sec-business'] ? (
                <ChevronDown className="w-4.5 h-4.5 text-slate-400" />
              ) : (
                <ChevronUp className="w-4.5 h-4.5 text-slate-400" />
              )}
            </div>
          </button>

          {!collapsedSections['sec-business'] && (
          <div className="space-y-5">

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-navy-800 mb-1">
                Clinic / Practice Name
              </label>
              <input
                type="text"
                value={form.clinicName}
                onChange={(e) => updateField('clinicName', e.target.value)}
                placeholder="e.g. HealthSmart Upper Cervical Care"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-navy-800 mb-1">
                Street Address
              </label>
              <input
                type="text"
                value={form.clinicAddress}
                onChange={(e) => updateField('clinicAddress', e.target.value)}
                placeholder="Street address & suite"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-navy-800 mb-1">City</label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => updateField('city', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-navy-800 mb-1">
                State / Province
              </label>
              <input
                type="text"
                value={form.stateRegion}
                onChange={(e) => updateField('stateRegion', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-navy-800 mb-1">Postal Code</label>
              <input
                type="text"
                value={form.postalCode}
                onChange={(e) => updateField('postalCode', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-navy-800 mb-1">Country</label>
              <input
                type="text"
                value={form.country}
                onChange={(e) => updateField('country', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-navy-800 mb-1">
                Business / Office Phone
              </label>
              <input
                type="text"
                value={form.businessPhone}
                onChange={(e) => updateField('businessPhone', e.target.value)}
                placeholder="Office phone number"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-navy-800 mb-1">
                Clinic Website URL
              </label>
              <input
                type="text"
                value={form.website}
                onChange={(e) => updateField('website', e.target.value)}
                placeholder="https://yourclinic.com"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
              />
            </div>
          </div>

          {/* Doctor Official Portrait Photo (Displayed Over State/Country Map) */}
          <div
            id="sec-portrait"
            className={`pt-3 border-t border-slate-100 rounded-xl transition-all ${
              highlightedSec === 'sec-portrait' ? 'p-3 ring-4 ring-gold-200/70 bg-gold-50/30' : ''
            }`}
          >
            <label className="block text-xs font-semibold text-navy-800 mb-2 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-gold-600" />
              Doctor Official Portrait Photo (Displayed Over State / Country Map — Uncropped Preview)
            </label>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-center">
              <div
                onClick={() => {
                  if (form.doctorPhotoUrl && !portraitError) {
                    setPhotoLightbox({
                      url: form.doctorPhotoUrl,
                      title: `${formatMemberName(form)} — Official Portrait Photo`,
                    });
                  }
                }}
                className={`md:col-span-2 h-52 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center relative group ${
                  form.doctorPhotoUrl && !portraitError ? 'cursor-zoom-in' : ''
                }`}
              >
                {form.doctorPhotoUrl && !portraitError ? (
                  <>
                    <img
                      src={form.doctorPhotoUrl}
                      alt="Doctor portrait preview"
                      className="w-full h-full object-contain p-1"
                      onError={() => setPortraitError(true)}
                    />
                    <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-navy-950/80 text-white text-[10px] font-bold shadow-sm group-hover:bg-gold-600 transition-colors">
                      <ZoomIn className="w-3 h-3" />
                      Click for full size
                    </span>
                  </>
                ) : (
                  <div className="text-center px-3 text-slate-400">
                    <User className="w-7 h-7 mx-auto mb-1" />
                    <p className="text-[11px]">No official portrait yet</p>
                  </div>
                )}
              </div>
              <div className="md:col-span-3 space-y-2.5">
                <input
                  type="text"
                  value={
                    form.doctorPhotoUrl.startsWith('data:')
                      ? '(Uploaded local portrait)'
                      : form.doctorPhotoUrl
                  }
                  onChange={(e) => {
                    setPortraitError(false);
                    updateField('doctorPhotoUrl', e.target.value);
                  }}
                  placeholder="Paste official doctor headshot URL (https://...)"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-navy-500"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-navy-50 hover:bg-navy-100 text-navy-800 text-xs font-semibold transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Portrait Photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handlePhotoUpload('doctorPhotoUrl', e)}
                      className="hidden"
                    />
                  </label>
                  {form.doctorPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => updateField('doctorPhotoUrl', '')}
                      className="text-xs text-slate-400 hover:text-rose-600 font-medium px-2 py-1"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Office Photo Upload / URL Box */}
          <div
            id="sec-office-photo"
            className={`pt-3 border-t border-slate-100 rounded-xl transition-all ${
              highlightedSec === 'sec-office-photo' ? 'p-3 ring-4 ring-gold-200/70 bg-gold-50/30' : ''
            }`}
          >
            <label className="block text-xs font-semibold text-navy-800 mb-2 flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5 text-gold-600" />
              Office / Clinic Photo (Uncropped Preview)
            </label>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-center">
              <div
                onClick={() => {
                  if (form.officePhotoUrl && !imgError) {
                    setPhotoLightbox({
                      url: form.officePhotoUrl,
                      title: `${form.clinicName || formatMemberName(form)} — Office / Clinic Photo`,
                    });
                  }
                }}
                className={`md:col-span-2 h-52 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center relative group ${
                  form.officePhotoUrl && !imgError ? 'cursor-zoom-in' : ''
                }`}
              >
                {form.officePhotoUrl && !imgError ? (
                  <>
                    <img
                      src={form.officePhotoUrl}
                      alt="Clinic preview"
                      className="w-full h-full object-contain p-1"
                      onError={() => setImgError(true)}
                    />
                    <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-navy-950/80 text-white text-[10px] font-bold shadow-sm group-hover:bg-gold-600 transition-colors">
                      <ZoomIn className="w-3 h-3" />
                      Click for full size
                    </span>
                  </>
                ) : (
                  <div className="text-center px-3 text-slate-400">
                    <ImageIcon className="w-7 h-7 mx-auto mb-1" />
                    <p className="text-[11px]">No office photo yet</p>
                  </div>
                )}
              </div>
              <div className="md:col-span-3 space-y-2.5">
                <input
                  type="text"
                  value={form.officePhotoUrl.startsWith('data:') ? '(Uploaded local photo)' : form.officePhotoUrl}
                  onChange={(e) => {
                    setImgError(false);
                    updateField('officePhotoUrl', e.target.value);
                  }}
                  placeholder="Paste office photo URL (https://...)"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-navy-500"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-navy-50 hover:bg-navy-100 text-navy-800 text-xs font-semibold transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Photo from Device
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handlePhotoUpload('officePhotoUrl', e)}
                      className="hidden"
                    />
                  </label>
                  {form.officePhotoUrl && (
                    <button
                      type="button"
                      onClick={() => updateField('officePhotoUrl', '')}
                      className="text-xs text-slate-400 hover:text-rose-600 font-medium px-2 py-1"
                    >
                      Clear Photo
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
          </div>
          )}
        </section>

        {/* SECTION 3: SOCIAL MEDIA TAGGING WITH PER-PLATFORM N/A OPT OUT */}
        <section
          id="sec-social"
          className={`bg-white rounded-2xl border shadow-card p-6 transition-all ${
            collapsedSections['sec-social'] ? '' : 'space-y-4'
          } ${
            highlightedSec === 'sec-social'
              ? 'border-gold-500 ring-4 ring-gold-200/70'
              : 'border-slate-200/80'
          }`}
        >
          <button
            type="button"
            onClick={() => toggleSectionCollapse('sec-social')}
            className={`w-full flex items-center justify-between gap-3 text-left ${
              collapsedSections['sec-social'] ? '' : 'border-b border-slate-100 pb-3.5'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-navy-50 text-navy-800 flex items-center justify-center shrink-0">
                <Share2 className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-navy-900">
                  3. Social Media Accounts to Be Tagged
                </h2>
                <p className="text-xs text-slate-500">
                  Enter your handle (<strong>@ is added automatically</strong>) or URL, click{' '}
                  <strong>Open</strong> to confirm the link, or select <strong>N/A (Opt Out)</strong>{' '}
                  one by one.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {sectionStatus['sec-social'] ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Completed
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                  Action Needed
                </span>
              )}
              {collapsedSections['sec-social'] ? (
                <ChevronDown className="w-4.5 h-4.5 text-slate-400" />
              ) : (
                <ChevronUp className="w-4.5 h-4.5 text-slate-400" />
              )}
            </div>
          </button>

          {!collapsedSections['sec-social'] && (
          <div className="space-y-3">
            {SOCIAL_PLATFORMS.map((platform) => {
              const entry = form.socialMedia[platform.key];
              const openUrl = !entry.optOut && entry.value.trim()
                ? formatSocialUrl(platform.key, entry.value)
                : '';
              return (
                <div
                  key={platform.key}
                  className={`flex flex-col sm:flex-row sm:items-center gap-2.5 p-3 rounded-xl border transition-colors ${
                    entry.optOut
                      ? 'bg-slate-50 border-slate-200/70'
                      : 'bg-white border-slate-200 focus-within:border-navy-400'
                  }`}
                >
                  <div className="flex items-center gap-2.5 sm:w-44 shrink-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        entry.optOut
                          ? 'bg-slate-200 text-slate-400'
                          : 'bg-navy-900 text-white'
                      }`}
                    >
                      <SocialIcon platform={platform.key} className="w-4 h-4" />
                    </div>
                    <span
                      className={`text-xs font-bold ${
                        entry.optOut ? 'text-slate-400 line-through' : 'text-navy-900'
                      }`}
                    >
                      {platform.label}
                    </span>
                  </div>

                  <input
                    type="text"
                    disabled={entry.optOut}
                    value={entry.optOut ? '' : entry.value}
                    onChange={(e) => {
                      const raw = e.target.value;
                      // Auto-add @ on first character unless typing a URL (http/www/domain)
                      let next = raw;
                      if (
                        raw &&
                        !raw.startsWith('@') &&
                        !/^(h|ht|htt|http|w|ww|www|fb|fac|ins|thr|tik|you)/i.test(raw) &&
                        !raw.includes('.') &&
                        !raw.includes('/')
                      ) {
                        next = `@${raw}`;
                      }
                      updateSocial(platform.key, { value: next, optOut: false });
                    }}
                    onBlur={(e) => {
                      const normalized = normalizeSocialHandle(e.target.value);
                      if (normalized !== entry.value) {
                        updateSocial(platform.key, { value: normalized, optOut: false });
                      }
                    }}
                    placeholder={
                      entry.optOut
                        ? 'Opted out — will not be tagged on this platform'
                        : platform.placeholder
                    }
                    className={`flex-1 rounded-lg border px-3 py-2 text-sm focus:outline-none ${
                      entry.optOut
                        ? 'bg-slate-100 border-slate-200 text-slate-400 italic cursor-not-allowed'
                        : 'bg-white border-slate-200 text-navy-900 focus:ring-2 focus:ring-navy-500'
                    }`}
                  />

                  <div className="flex items-center gap-1.5 shrink-0">
                    {openUrl && (
                      <a
                        href={openUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Open ${openUrl} in a new tab to confirm`}
                        className="px-3 py-2 rounded-lg bg-navy-50 hover:bg-navy-900 text-navy-800 hover:text-white border border-navy-200 text-xs font-bold inline-flex items-center gap-1 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        updateSocial(platform.key, {
                          optOut: !entry.optOut,
                          value: !entry.optOut ? '' : entry.value,
                        })
                      }
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-all ${
                        entry.optOut
                          ? 'bg-slate-700 text-white border-slate-700'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-200 hover:text-navy-900'
                      }`}
                    >
                      {entry.optOut ? '✓ N/A (Opted Out)' : 'N/A — Opt Out'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </section>

        {/* SECTION 4: GSC 2027 HOSPITALITY, DR. RUSSAMANO SERVICE & EQUIPMENT */}
        <section
          id="sec-preferences"
          className={`bg-white rounded-2xl border border-slate-200/80 shadow-card p-6 transition-all ${
            collapsedSections['sec-preferences'] ? '' : 'space-y-6'
          }`}
        >
          <button
            type="button"
            onClick={() => toggleSectionCollapse('sec-preferences')}
            className={`w-full flex items-center justify-between gap-3 text-left ${
              collapsedSections['sec-preferences'] ? '' : 'border-b border-slate-100 pb-3.5'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gold-100 text-gold-700 flex items-center justify-center shrink-0">
                <Wrench className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-navy-900">
                  4. Hotel Room, Dinner RSVP, Drinks, Service &amp; Equipment
                </h2>
                <p className="text-xs text-slate-500 leading-snug">
                  {collapsedSections['sec-preferences']
                    ? `Room: ${form.isInstructor ? 'Booked by GSC (Tue–Sun)' : form.eventPreferences.stayingAtHotel === 'No' ? 'Not at Hotel' : form.eventPreferences.roomBooked || '—'} · Thu: ${form.eventPreferences.thursdayDinnerRsvp || '—'} · Fri: ${form.eventPreferences.fridayDinnerRsvp || '—'} · Service: ${form.eventPreferences.russamanoService || '—'}`
                    : "Confirm hotel booking & roommate sync, meals, drinks, extra shirts, tools, and Dr. Russamano's schedule"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {sectionStatus['sec-preferences'] ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Completed
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                  Action Needed
                </span>
              )}
              {collapsedSections['sec-preferences'] ? (
                <ChevronDown className="w-4.5 h-4.5 text-slate-400" />
              ) : (
                <ChevronUp className="w-4.5 h-4.5 text-slate-400" />
              )}
            </div>
          </button>

          {!collapsedSections['sec-preferences'] && (
          <div className="space-y-6">

          {/* Hotel Room Booked & Synced Roommate */}
          {(() => {
            if (doctor.isInstructor) {
              return (
                <div
                  id="sec-hotel"
                  className={`p-5 rounded-2xl bg-gradient-to-br from-emerald-50/90 via-white to-amber-50/50 border-2 space-y-4 transition-all ${
                    highlightedSec === 'sec-hotel'
                      ? 'border-gold-500 ring-4 ring-gold-200/70'
                      : 'border-emerald-200'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                        <BedDouble className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-extrabold uppercase tracking-wider mb-1">
                          ✓ Booked &amp; Paid by GSC · No Need to Book
                        </span>
                        <h3 className="text-sm font-extrabold text-navy-950">
                          Instructor Hotel Accommodation — Hampton Inn Carefree
                        </h3>
                        <p className="text-xs text-slate-700 mt-0.5">
                          Your hotel room at <strong>Hampton Inn Carefree</strong> (2 Easy St,
                          Carefree, AZ 85377) will be{' '}
                          <strong>booked directly by GSC from Tuesday, Feb 2 to Sunday, Feb 7, 2027</strong>.
                          You do not need to book a room yourself.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-navy-800 mb-1">
                      Room Preference or Arrival / Departure Notes (Optional)
                    </label>
                    <input
                      type="text"
                      value={form.eventPreferences.roommateNotes || ''}
                      onChange={(e) => updatePref('roommateNotes', e.target.value)}
                      placeholder="e.g. Ground floor single room requested, arriving Monday evening, etc."
                      className="w-full rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              );
            }

            const otherMembers = doctors
              .filter((d) => d.id !== doctor.id)
              .sort((a, b) => a.lastName.localeCompare(b.lastName));
            const lookingMembers = otherMembers.filter(
              (d) =>
                d.eventPreferences.stayingAtHotel !== 'No' &&
                d.eventPreferences.roommateStatus === 'Looking'
            );
            const matchedMate = form.eventPreferences.roommateDoctorId
              ? doctors.find((d) => d.id === form.eventPreferences.roommateDoctorId) || null
              : null;
            const notStayingAtHotel = form.eventPreferences.stayingAtHotel === 'No';

            return (
              <div
                id="sec-hotel"
                className={`p-5 rounded-2xl bg-gradient-to-br from-sky-50/70 via-white to-slate-50 border space-y-4 transition-all ${
                  highlightedSec === 'sec-hotel'
                    ? 'border-gold-500 ring-4 ring-gold-200/70'
                    : 'border-sky-200/90'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-navy-900 text-gold-300 flex items-center justify-center shrink-0">
                      <BedDouble className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-navy-900">
                        Hotel Room &amp; Roommate (Hampton Inn Carefree)
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Book with the GSC group rate link, tell us if you&apos;re staying by
                        yourself or sharing (<strong>automatically syncs both profiles</strong>), or
                        let us know where you&apos;re staying if outside the hotel.
                      </p>
                    </div>
                  </div>
                  <a
                    href={HAMPTON_BOOKING_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gold-500 hover:bg-gold-600 text-navy-950 text-xs font-extrabold shadow-xs transition-colors shrink-0"
                  >
                    <Hotel className="w-3.5 h-3.5" />
                    Book Hotel (GSC Group Link)
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                {/* Staying at Hampton Inn Carefree vs Not staying at hotel */}
                <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-navy-900">
                      Are you staying at Hampton Inn Carefree?
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Official GSC 2027 course hotel · 2 Easy St, Carefree, AZ 85377
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        updatePref('stayingAtHotel', 'Yes');
                      }}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-all ${
                        !notStayingAtHotel
                          ? 'bg-navy-900 text-white border-navy-900'
                          : 'bg-slate-50 text-navy-800 border-slate-200 hover:border-navy-400'
                      }`}
                    >
                      Yes, Staying at Hampton Inn
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updatePref('stayingAtHotel', 'No');
                        updatePref('roomBooked', '');
                        updatePref('roommateStatus', '');
                        updatePref('roommateDoctorId', '');
                      }}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-all ${
                        notStayingAtHotel
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-slate-50 text-navy-800 border-slate-200 hover:border-navy-400'
                      }`}
                    >
                      Not Staying at the Hotel
                    </button>
                  </div>
                </div>

                {notStayingAtHotel ? (
                  <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2.5">
                    <label className="block text-xs font-extrabold text-amber-950">
                      Not staying at Hampton Inn Carefree — Where do you stay? *
                    </label>
                    <input
                      type="text"
                      value={form.eventPreferences.alternateLodging || ''}
                      onChange={(e) => updatePref('alternateLodging', e.target.value)}
                      placeholder="e.g. Airbnb in Carefree/Cave Creek, Civana Resort, staying with family/friends, local resident"
                      className="w-full rounded-xl border border-amber-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-navy-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                ) : (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  {/* Booked? */}
                  <div className="md:col-span-5 p-4 rounded-xl bg-white border border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-navy-900">Booked?</span>
                      <span className="text-[10px] font-semibold text-slate-400">
                        Hampton Inn Carefree
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {(['Yes', 'No'] as YesNoPending[]).map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => {
                            updatePref('stayingAtHotel', 'Yes');
                            updatePref('roomBooked', val);
                          }}
                          className={`py-2.5 rounded-lg text-xs font-bold border transition-all ${
                            form.eventPreferences.roomBooked === val
                              ? val === 'Yes'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-amber-600 text-white border-amber-600'
                              : 'bg-slate-50 text-navy-800 border-slate-200 hover:border-navy-400'
                          }`}
                        >
                          {val === 'Yes' ? 'Yes, Booked ✓' : 'Not Booked Yet'}
                        </button>
                      ))}
                    </div>
                    {form.eventPreferences.roomBooked !== 'Yes' && (
                      <a
                        href={HAMPTON_BOOKING_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-navy-800 hover:text-gold-600 underline pt-0.5"
                      >
                        Book now via group.hamptoninn.com/xkjat6
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  {/* By yourself? / Who is your roommate? */}
                  <div className="md:col-span-7 p-4 rounded-xl bg-white border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-navy-900">
                        By Yourself or With a Roommate?
                      </span>
                      <span className="text-[10px] font-semibold text-sky-700 inline-flex items-center gap-1">
                        <RefreshCw className="w-2.5 h-2.5" />
                        2-Way Member Sync
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {(
                        [
                          { val: 'Solo', label: 'By Myself (Solo)' },
                          { val: 'Looking', label: 'Looking for One' },
                          { val: 'Matched', label: 'Share w/ Roommate' },
                        ] as { val: RoommateStatus; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => {
                            updatePref('stayingAtHotel', 'Yes');
                            updatePref('roommateStatus', opt.val);
                            if (opt.val !== 'Matched') {
                              updatePref('roommateDoctorId', '');
                            }
                          }}
                          className={`py-2 px-2.5 rounded-lg text-xs font-bold border transition-all ${
                            form.eventPreferences.roommateStatus === opt.val
                              ? opt.val === 'Matched'
                                ? 'bg-navy-900 text-white border-navy-900'
                                : opt.val === 'Looking'
                                  ? 'bg-violet-600 text-white border-violet-600'
                                  : 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-50 text-navy-800 border-slate-200 hover:border-navy-400'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {/* Looking for Roommate -> Quick pair chips */}
                    {form.eventPreferences.roommateStatus === 'Looking' && (
                      <div className="rounded-xl bg-violet-50/80 border border-violet-200 p-3 space-y-2">
                        <p className="text-[11px] font-bold text-violet-900">
                          Other GSC 2027 Members Looking for a Roommate ({lookingMembers.length}):
                        </p>
                        {lookingMembers.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {lookingMembers.map((m) => (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  updatePref('roommateStatus', 'Matched');
                                  updatePref('roommateDoctorId', m.id);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-white hover:bg-violet-600 hover:text-white border border-violet-300 text-violet-950 text-[11px] font-bold transition-colors"
                              >
                                Pair with {formatMemberName(m)}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] text-violet-800/80">
                            You&apos;re listed as looking! Other doctors will see you here so you
                            can pair up.
                          </p>
                        )}
                      </div>
                    )}

                    {/* Matched -> Member selector + synced roommate status card */}
                    {form.eventPreferences.roommateStatus === 'Matched' && (
                      <div className="space-y-2.5 pt-1">
                        <label className="block text-[11px] font-bold text-navy-800">
                          Who is your roommate?
                        </label>
                        <select
                          value={form.eventPreferences.roommateDoctorId || ''}
                          onChange={(e) => updatePref('roommateDoctorId', e.target.value)}
                          className="w-full rounded-xl border border-navy-300 bg-slate-50 px-3 py-2 text-xs font-bold text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-500 focus:bg-white"
                        >
                          <option value="">— Select your GSC 2027 roommate —</option>
                          {otherMembers.map((m) => {
                            const mStatus = m.eventPreferences.roommateStatus;
                            const mMateId = m.eventPreferences.roommateDoctorId;
                            const mMate = mMateId
                              ? doctors.find((x) => x.id === mMateId)
                              : null;
                            const tag =
                              mMateId === doctor.id
                                ? ' (Synced with you ✓)'
                                : mStatus === 'Looking'
                                  ? ' (Looking for roommate)'
                                  : mMate
                                    ? ` (Currently w/ ${formatMemberName(mMate)})`
                                    : '';
                            return (
                              <option key={m.id} value={m.id}>
                                {formatMemberName(m)} — {m.city}, {m.stateRegion}
                                {tag}
                              </option>
                            );
                          })}
                        </select>

                        {matchedMate && (
                          <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 p-3 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {matchedMate.doctorPhotoUrl ? (
                                <img
                                  src={matchedMate.doctorPhotoUrl}
                                  alt={formatMemberName(matchedMate)}
                                  className="w-10 h-10 rounded-full object-cover object-top border border-emerald-300 shrink-0"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-navy-900 text-gold-300 text-xs font-bold flex items-center justify-center shrink-0">
                                  {matchedMate.firstName[0]}
                                  {matchedMate.lastName[0]}
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold text-navy-950 truncate">
                                  {formatMemberName(matchedMate)}
                                </p>
                                <p className="text-[11px] text-slate-600 truncate">
                                  {matchedMate.city}, {matchedMate.stateRegion} · Room:{' '}
                                  <strong>
                                    {matchedMate.eventPreferences.roomBooked === 'Yes'
                                      ? 'Booked ✓'
                                      : matchedMate.eventPreferences.roomBooked === 'No'
                                        ? 'Not booked yet'
                                        : 'Pending'}
                                  </strong>
                                </p>
                              </div>
                            </div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold shrink-0">
                              <RefreshCw className="w-3 h-3" />
                              Synced ⇄
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                )}

                <div>
                  <label className="block text-[11px] font-semibold text-navy-800 mb-1">
                    Hotel / Check-in Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.eventPreferences.roommateNotes || ''}
                    onChange={(e) => updatePref('roommateNotes', e.target.value)}
                    placeholder="e.g. Check-in Tue Feb 2 – Check-out Sun Feb 7, or staying with spouse / family"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-navy-500"
                  />
                </div>
              </div>
            );
          })()}

          {/* X-RAY POSITIONING PRACTICAL (TOP 3 SLOTS · FCFS) & PRE-CLASS GROUP LEADERS */}
          {(() => {
            const top3 = form.eventPreferences.xrayPracticalTop3 || [];
            const assignedSlot = form.eventPreferences.xrayPracticalAssignedSlot || '';
            const teams = getDoctorPeerTeams(doctor.id);
            const primaryTeam = teams[0] || null;
            const teamMembers = primaryTeam
              ? primaryTeam.memberIds
                  .map((mid) => doctors.find((d) => d.id === mid))
                  .filter((d): d is DoctorProfile => Boolean(d))
              : [];
            const selectedLeaders = form.eventPreferences.adjustmentGroupLeaders || [];

            const toggleXraySlot = (slotId: string) => {
              const idx = top3.indexOf(slotId);
              let next: string[];
              if (idx >= 0) {
                next = top3.filter((id) => id !== slotId);
              } else {
                if (top3.length >= 3) {
                  next = [...top3.slice(0, 2), slotId];
                } else {
                  next = [...top3, slotId];
                }
              }
              updatePref('xrayPracticalTop3', next);
              if (next.length > 0 && !form.eventPreferences.xrayPracticalRequestedAt) {
                updatePref('xrayPracticalRequestedAt', new Date().toISOString());
              }
            };

            const toggleGroupLeader = (memberId: string) => {
              const exists = selectedLeaders.includes(memberId);
              let next: string[];
              if (exists) {
                next = selectedLeaders.filter((id) => id !== memberId);
              } else if (selectedLeaders.length >= 2) {
                next = [selectedLeaders[1], memberId];
              } else {
                next = [...selectedLeaders, memberId];
              }
              updatePref('adjustmentGroupLeaders', next);
            };

            return (
              <div
                id="sec-practical-slots"
                className={`p-5 rounded-2xl bg-gradient-to-br from-indigo-50/60 via-white to-violet-50/40 border space-y-5 transition-all ${
                  highlightedSec === 'sec-practical-slots'
                    ? 'border-gold-500 ring-4 ring-gold-200/70'
                    : 'border-indigo-200/90'
                }`}
              >
                {/* Part A: X-Ray Positioning Practice / Practical Top 3 Slots */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-navy-900 text-gold-300 flex items-center justify-center shrink-0">
                        <CalendarClock className="w-4.5 h-4.5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-navy-900">
                          X-Ray Positioning Practice / Practical — Choose Top 3 Spots (1-Hour Slots)
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          <strong>Location: Dr. Marshall Dickholtz&apos;s Carefree Office</strong>{' '}
                          (7301 E. Sundance Trail, Suite B202, Carefree, AZ 85377) · Pick your{' '}
                          <strong>Top 3 preferred 1-hour slots</strong> in order (#1, #2, #3) —
                          assigned <strong>first-come, first-served</strong>.
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-900 border border-indigo-200 text-[11px] font-bold">
                      {top3.length} / 3 Selected · First Come, First Served
                    </span>
                  </div>

                  {assignedSlot && (
                    <div className="rounded-xl bg-emerald-50 border-2 border-emerald-300 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-emerald-950 font-bold">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        Confirmed Assigned X-Ray Practical Slot:
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-extrabold">
                        {getXraySlotLabel(assignedSlot)}
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {XRAY_PRACTICAL_SLOTS.map((slot) => {
                      const rank = top3.indexOf(slot.id); // 0, 1, 2 or -1
                      const isAssigned = assignedSlot === slot.id;
                      const demandCount = doctors.filter((d) =>
                        (d.eventPreferences.xrayPracticalTop3 || []).includes(slot.id)
                      ).length;
                      const assignedCount = doctors.filter(
                        (d) => d.eventPreferences.xrayPracticalAssignedSlot === slot.id
                      ).length;

                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => toggleXraySlot(slot.id)}
                          className={`p-3 rounded-xl border-2 text-left transition-all relative ${
                            isAssigned
                              ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                              : rank === 0
                                ? 'bg-navy-900 text-white border-navy-900 shadow-sm'
                                : rank === 1
                                  ? 'bg-indigo-700 text-white border-indigo-700 shadow-sm'
                                  : rank === 2
                                    ? 'bg-sky-700 text-white border-sky-700 shadow-sm'
                                    : 'bg-white text-navy-900 border-slate-200 hover:border-indigo-400'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className={`text-[10px] font-extrabold uppercase tracking-wider ${
                                rank >= 0 || isAssigned ? 'text-gold-300' : 'text-slate-500'
                              }`}
                            >
                              {slot.day} · {slot.date}
                            </span>
                            {isAssigned ? (
                              <span className="px-1.5 py-0.5 rounded bg-white text-emerald-800 text-[9.5px] font-extrabold">
                                Assigned ✓
                              </span>
                            ) : rank >= 0 ? (
                              <span className="px-1.5 py-0.5 rounded bg-gold-500 text-navy-950 text-[10px] font-extrabold">
                                Choice #{rank + 1}
                              </span>
                            ) : null}
                          </div>
                          <p className="text-xs font-extrabold mt-1">{slot.time}</p>
                          <p
                            className={`text-[10px] mt-1 ${
                              rank >= 0 || isAssigned ? 'text-slate-200' : 'text-slate-400'
                            }`}
                          >
                            1 hr · {demandCount} picked
                            {assignedCount > 0 ? ` · ${assignedCount} assigned` : ''}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {top3.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 bg-white rounded-xl border border-slate-200 px-3 py-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-navy-900">Your Top 3:</strong>
                        {top3.map((sid, idx) => (
                          <span
                            key={sid}
                            className="px-2 py-0.5 rounded-md bg-navy-50 text-navy-900 font-bold border border-navy-200"
                          >
                            #{idx + 1} {getXraySlotLabel(sid)}
                          </span>
                        ))}
                      </div>
                      {form.eventPreferences.xrayPracticalRequestedAt && (
                        <span className="text-[10px] text-slate-400">
                          FCFS Timestamp:{' '}
                          {new Date(form.eventPreferences.xrayPracticalRequestedAt).toLocaleString()}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Part B: 30 Min Before Regular Class — Adjustment Practice & Eval Group Leaders */}
                <div className="pt-4 border-t border-indigo-200/70 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="inline-block px-2 py-0.5 rounded bg-violet-100 text-violet-900 text-[10px] font-extrabold uppercase tracking-wider mb-1">
                        30 Min Before Regular Class · Thu 8:30 AM · Fri 7:30 AM · Sat 7:30 AM
                      </span>
                      <h4 className="text-sm font-bold text-navy-900">
                        Adjustment Practice &amp; Evaluation — Assigned Peer Team Leaders
                      </h4>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Assigned leaders from{' '}
                        <strong>{primaryTeam ? primaryTeam.name : 'your Peer Review Group'}</strong>{' '}
                        (synced from the red Team Leaders in the GSC 2027 Progress sheet) lead daily
                        pre-class adjustment practice &amp; evaluation and have edit-screen access to
                        support their group members.
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-violet-100 text-violet-900 border border-violet-200 text-[11px] font-bold shrink-0">
                      {selectedLeaders.length} / 2 Leaders Selected
                    </span>
                  </div>

                  {teamMembers.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {teamMembers.map((member) => {
                        const leaderIdx = selectedLeaders.indexOf(member.id);
                        const isLeader = leaderIdx >= 0;
                        return (
                          <button
                            key={member.id}
                            type="button"
                            onClick={() => toggleGroupLeader(member.id)}
                            className={`p-3 rounded-xl border-2 text-left transition-all flex items-center gap-2.5 ${
                              isLeader
                                ? 'bg-violet-700 text-white border-violet-800 shadow-sm'
                                : 'bg-white text-navy-900 border-slate-200 hover:border-violet-400'
                            }`}
                          >
                            {member.doctorPhotoUrl ? (
                              <img
                                src={member.doctorPhotoUrl}
                                alt={formatMemberName(member)}
                                className="w-9 h-9 rounded-full object-cover object-top border border-white/60 shrink-0"
                              />
                            ) : (
                              <span
                                className={`w-9 h-9 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                                  isLeader
                                    ? 'bg-white/20 text-white'
                                    : 'bg-navy-100 text-navy-800'
                                }`}
                              >
                                {member.firstName[0]}
                                {member.lastName[0]}
                              </span>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-extrabold truncate">
                                {formatMemberName(member)}
                              </p>
                              <p
                                className={`text-[10px] font-bold mt-0.5 ${
                                  isLeader ? 'text-gold-300' : 'text-slate-400'
                                }`}
                              >
                                {isLeader
                                  ? `★ Group Leader #${leaderIdx + 1}`
                                  : 'Click to pick as Leader'}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 italic bg-white rounded-xl border border-slate-200 px-3.5 py-2.5">
                      Instructors &amp; Chair oversee all groups during pre-class Adjustment
                      Practice &amp; Evaluation (30 min before regular class).
                    </p>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Preferred Drinks */}
          <div
            id="sec-drinks"
            className={`space-y-2 rounded-xl transition-all ${
              highlightedSec === 'sec-drinks' ? 'p-3 ring-4 ring-gold-200/70 bg-gold-50/30' : ''
            }`}
          >
            <label className="text-xs font-bold text-navy-900 flex items-center gap-1.5">
              <Coffee className="w-4 h-4 text-navy-600" />
              Preferred Drinks (Non-Alcoholic &amp; Alcohol)
            </label>
            <div className="space-y-1.5">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Non-Alcoholic / Daytime
              </p>
              <div className="flex flex-wrap gap-1.5">
                {DRINK_PRESETS.map((drink) => {
                  const active = form.eventPreferences.preferredDrinks
                    .toLowerCase()
                    .includes(drink.toLowerCase());
                  return (
                    <button
                      key={drink}
                      type="button"
                      onClick={() => toggleChip('preferredDrinks', drink)}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
                        active
                          ? 'bg-navy-900 text-white border-navy-900'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-navy-300'
                      }`}
                    >
                      {drink}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="space-y-1.5 pt-1">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-gold-700">
                Alcohol / Evening Dinner Drinks
              </p>
              <div className="flex flex-wrap gap-1.5">
                {ALCOHOL_PRESETS.map((drink) => {
                  const active = form.eventPreferences.preferredDrinks
                    .toLowerCase()
                    .includes(drink.toLowerCase());
                  return (
                    <button
                      key={drink}
                      type="button"
                      onClick={() => toggleChip('preferredDrinks', drink)}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
                        active
                          ? 'bg-gold-600 text-white border-gold-600'
                          : 'bg-amber-50/70 text-amber-950 border-amber-200 hover:border-gold-400'
                      }`}
                    >
                      {drink}
                    </button>
                  );
                })}
              </div>
            </div>
            <input
              type="text"
              value={form.eventPreferences.preferredDrinks}
              onChange={(e) => updatePref('preferredDrinks', e.target.value)}
              placeholder="Select above or type your preferred drinks & alcohol (e.g. Sparkling water, Red Wine, Sake)"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
            />
          </div>

          {/* Dietary Restrictions */}
          <div
            id="sec-dietary"
            className={`space-y-2 rounded-xl transition-all ${
              highlightedSec === 'sec-dietary' ? 'p-3 ring-4 ring-gold-200/70 bg-gold-50/30' : ''
            }`}
          >
            <label className="text-xs font-bold text-navy-900 flex items-center gap-1.5">
              <Utensils className="w-4 h-4 text-navy-600" />
              Dietary Restrictions / Allergies
            </label>
            <div className="rounded-xl bg-amber-50 border border-amber-200/90 px-3 py-2 text-[11.5px] text-amber-950 font-medium flex items-start gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Note:</strong> GSC cannot accommodate all dietary requests, but we will do
                what we can to support your needs.
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DIETARY_PRESETS.map((diet) => {
                const active = form.eventPreferences.dietaryRestrictions
                  .toLowerCase()
                  .includes(diet.toLowerCase());
                return (
                  <button
                    key={diet}
                    type="button"
                    onClick={() => toggleChip('dietaryRestrictions', diet)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-navy-900 text-white border-navy-900'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-navy-300'
                    }`}
                  >
                    {diet}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={form.eventPreferences.dietaryRestrictions}
              onChange={(e) => updatePref('dietaryRestrictions', e.target.value)}
              placeholder="Enter any dietary restrictions or select 'None'"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
            />
          </div>

          {/* Dinner RSVP — Thursday & Friday Night (Additional Guests Extra Charge) */}
          <div
            id="sec-dinner"
            className={`p-5 rounded-2xl bg-gradient-to-br from-navy-50/80 via-slate-50 to-white border space-y-4 transition-all ${
              highlightedSec === 'sec-dinner'
                ? 'border-gold-500 ring-4 ring-gold-200/70'
                : 'border-navy-200/80'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-navy-900 text-gold-300 flex items-center justify-center shrink-0">
                  <UtensilsCrossed className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-navy-900">
                    Dinner RSVP — Thursday &amp; Friday Nights (Included with Registration)
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    <strong>Dinner on Thursday and Friday nights is included</strong> for all
                    registered doctors. Please RSVP below and note any additional guests (extra
                    charge per guest).
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 text-[11px] font-bold border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3" />
                  Thu &amp; Fri Included
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold border border-amber-200">
                  <Users className="w-3 h-3" />
                  Additional Guests = Extra Charge
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Thursday Night */}
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-navy-900">Thursday Night Dinner (Feb 4)</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold uppercase">
                    Included
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(['Yes', 'No'] as YesNoPending[]).map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        updatePref('thursdayDinnerRsvp', val);
                        if (val === 'No') updatePref('thursdayAdditionalGuests', 0);
                      }}
                      className={`py-2 rounded-lg text-xs font-bold border transition-all ${
                        form.eventPreferences.thursdayDinnerRsvp === val
                          ? val === 'Yes'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-navy-900 text-white border-navy-900'
                          : 'bg-slate-50 text-navy-800 border-slate-200 hover:border-navy-400'
                      }`}
                    >
                      {val === 'Yes' ? 'Yes, Attending' : 'No, Not Attending'}
                    </button>
                  ))}
                </div>
                {form.eventPreferences.thursdayDinnerRsvp === 'Yes' && (
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-navy-800">Additional Guests</p>
                      <p className="text-[10.5px] text-amber-700 font-medium">
                        Extra charge per guest (0 = just you)
                      </p>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={form.eventPreferences.thursdayAdditionalGuests}
                      onChange={(e) =>
                        updatePref(
                          'thursdayAdditionalGuests',
                          Math.max(0, Number(e.target.value) || 0)
                        )
                      }
                      className="w-16 rounded-lg border border-slate-300 px-2 py-1.5 text-center text-sm font-bold bg-white"
                    />
                  </div>
                )}
              </div>

              {/* Friday Night */}
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-navy-900">Friday Night Dinner (Feb 5)</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold uppercase">
                    Included
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(['Yes', 'No'] as YesNoPending[]).map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        updatePref('fridayDinnerRsvp', val);
                        if (val === 'No') updatePref('fridayAdditionalGuests', 0);
                      }}
                      className={`py-2 rounded-lg text-xs font-bold border transition-all ${
                        form.eventPreferences.fridayDinnerRsvp === val
                          ? val === 'Yes'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-navy-900 text-white border-navy-900'
                          : 'bg-slate-50 text-navy-800 border-slate-200 hover:border-navy-400'
                      }`}
                    >
                      {val === 'Yes' ? 'Yes, Attending' : 'No, Not Attending'}
                    </button>
                  ))}
                </div>
                {form.eventPreferences.fridayDinnerRsvp === 'Yes' && (
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-navy-800">Additional Guests</p>
                      <p className="text-[10.5px] text-amber-700 font-medium">
                        Extra charge per guest (0 = just you)
                      </p>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={form.eventPreferences.fridayAdditionalGuests}
                      onChange={(e) =>
                        updatePref(
                          'fridayAdditionalGuests',
                          Math.max(0, Number(e.target.value) || 0)
                        )
                      }
                      className="w-16 rounded-lg border border-slate-300 px-2 py-1.5 text-center text-sm font-bold bg-white"
                    />
                  </div>
                )}
              </div>
            </div>

            {(form.eventPreferences.thursdayAdditionalGuests > 0 ||
              form.eventPreferences.fridayAdditionalGuests > 0) && (
              <div>
                <label className="block text-xs font-semibold text-navy-800 mb-1">
                  Additional Guest Name(s) &amp; Dietary Notes (Optional)
                </label>
                <input
                  type="text"
                  value={form.eventPreferences.dinnerGuestNotes}
                  onChange={(e) => updatePref('dinnerGuestNotes', e.target.value)}
                  placeholder="e.g. Spouse: Jane Doe (Gluten-Free)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
                />
              </div>
            )}

            {/* Optional Group Dinners — Wednesday & Saturday Nights (NOT Included) */}
            <div className="pt-4 border-t border-navy-200/60 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-navy-900">
                    Willing to Join Group Dinner on Wednesday &amp; Saturday Nights?
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Optional group dinners — <strong>not included</strong> in course registration
                    (separate check / self-pay).
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-extrabold uppercase">
                  Not Included · Optional
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-navy-900">
                      Wednesday Night Dinner (Feb 3)
                    </span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Not Included</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Yes', 'No'] as YesNoPending[]).map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => updatePref('wednesdayDinnerRsvp', val)}
                        className={`py-2 rounded-lg text-xs font-bold border transition-all ${
                          form.eventPreferences.wednesdayDinnerRsvp === val
                            ? val === 'Yes'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-navy-900 text-white border-navy-900'
                            : 'bg-slate-50 text-navy-800 border-slate-200 hover:border-navy-400'
                        }`}
                      >
                        {val === 'Yes' ? 'Yes, Willing to Join' : 'No Thanks'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-navy-900">
                      Saturday Night Dinner (Feb 6)
                    </span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Not Included</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Yes', 'No'] as YesNoPending[]).map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => updatePref('saturdayDinnerRsvp', val)}
                        className={`py-2 rounded-lg text-xs font-bold border transition-all ${
                          form.eventPreferences.saturdayDinnerRsvp === val
                            ? val === 'Yes'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-navy-900 text-white border-navy-900'
                            : 'bg-slate-50 text-navy-800 border-slate-200 hover:border-navy-400'
                        }`}
                      >
                        {val === 'Yes' ? 'Yes, Willing to Join' : 'No Thanks'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Extra GSC T-Shirt Size */}
          <div
            id="sec-tshirt"
            className={`p-4 rounded-2xl bg-slate-50 border space-y-3 transition-all ${
              highlightedSec === 'sec-tshirt'
                ? 'border-gold-500 ring-4 ring-gold-200/70'
                : 'border-slate-200/80'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-navy-900 flex items-center gap-1.5">
                <Shirt className="w-4 h-4 text-navy-600" />
                Size of GSC T-Shirts (if you need extra)
              </label>
              {form.eventPreferences.extraTShirtSize &&
                form.eventPreferences.extraTShirtSize !== 'None' && (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-600">Extra Quantity:</span>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={form.eventPreferences.extraTShirtQty || 1}
                      onChange={(e) =>
                        updatePref('extraTShirtQty', Math.max(1, Number(e.target.value) || 1))
                      }
                      className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-center font-bold bg-white"
                    />
                  </div>
                )}
            </div>
            <div className="flex flex-wrap gap-2">
              {TSHIRT_SIZES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => {
                    updatePref('extraTShirtSize', s.value);
                    updatePref('extraTShirtQty', s.value === 'None' ? 0 : form.eventPreferences.extraTShirtQty || 1);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                    form.eventPreferences.extraTShirtSize === s.value
                      ? 'bg-navy-900 text-white border-navy-900 shadow-sm'
                      : 'bg-white text-navy-800 border-slate-200 hover:border-navy-400'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* DR. MICHAEL RUSSAMANO PROFESSIONAL SERVICE — HIGHLIGHTED RESERVATION REQUIRED */}
          <div
            id="sec-russamano"
            className={`p-5 rounded-2xl bg-gradient-to-br from-amber-50 via-gold-50 to-white border-2 space-y-4 transition-all ${
              highlightedSec === 'sec-russamano'
                ? 'border-gold-600 ring-4 ring-gold-300/70'
                : 'border-gold-300'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-gold-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                <CalendarClock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-navy-950">
                  Professional Service from Dr. Michael Russamano (Tue Feb 2 from 10:00 AM · Wed Feb 3)
                </h3>
                <p className="text-xs text-slate-700 mt-0.5">
                  Location: <strong>Dr. Dickholtz&apos;s Carefree Office</strong> ·{' '}
                  <strong>Fee: $100</strong> Checkup / Adjustment · <strong>$300</strong> New X-Rays
                  &amp; Adjustment
                </p>
                <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-100 text-rose-900 text-[11px] font-bold">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  MUST RESERVE IN ADVANCE — Walk-ins or unreserved requests will NOT be accepted.
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {RUSSAMANO_OPTIONS.map((opt) => {
                const selected = form.eventPreferences.russamanoService === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      updatePref('russamanoService', opt.value);
                      if (opt.value === 'Not Needed') {
                        updatePref('russamanoServiceType', '');
                      }
                    }}
                    className={`p-3.5 rounded-xl text-left border-2 transition-all ${
                      selected
                        ? 'bg-navy-900 text-white border-navy-900 shadow-md'
                        : 'bg-white text-navy-900 border-slate-200 hover:border-gold-400'
                    }`}
                  >
                    <p className="text-xs font-bold">{opt.title}</p>
                    <p
                      className={`text-[11px] mt-0.5 ${
                        selected ? 'text-slate-200' : 'text-slate-500'
                      }`}
                    >
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Service Type & Fee Selection */}
            {form.eventPreferences.russamanoService &&
              form.eventPreferences.russamanoService !== 'Not Needed' && (
                <div className="p-4 rounded-xl bg-white border border-gold-300 space-y-2.5">
                  <p className="text-xs font-extrabold text-navy-950">
                    Select Professional Service Type &amp; Fee:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(
                      [
                        {
                          val: 'Checkup / Adjustment ($100)',
                          price: '$100',
                          title: 'Checkup / Adjustment',
                          desc: 'NUCCA checkup and adjustment session',
                        },
                        {
                          val: 'New X-Rays & Adjustment ($300)',
                          price: '$300',
                          title: 'New X-Rays & Adjustment',
                          desc: 'Full new pre/post X-rays + adjustment session',
                        },
                      ] as {
                        val: RussamanoServiceType;
                        price: string;
                        title: string;
                        desc: string;
                      }[]
                    ).map((svc) => {
                      const active = form.eventPreferences.russamanoServiceType === svc.val;
                      return (
                        <button
                          key={svc.val}
                          type="button"
                          onClick={() => updatePref('russamanoServiceType', svc.val)}
                          className={`p-3 rounded-xl border-2 text-left transition-all flex items-center justify-between gap-2 ${
                            active
                              ? 'bg-gold-500 text-navy-950 border-gold-600 shadow-sm'
                              : 'bg-slate-50 text-navy-900 border-slate-200 hover:border-gold-400'
                          }`}
                        >
                          <div>
                            <p className="text-xs font-extrabold">{svc.title}</p>
                            <p
                              className={`text-[10.5px] mt-0.5 ${
                                active ? 'text-navy-900/80' : 'text-slate-500'
                              }`}
                            >
                              {svc.desc}
                            </p>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-lg text-sm font-extrabold shrink-0 ${
                              active ? 'bg-navy-950 text-gold-300' : 'bg-white border border-slate-200 text-navy-950'
                            }`}
                          >
                            {svc.price}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

            <div className="rounded-xl bg-rose-50 border-2 border-rose-300 px-3.5 py-2.5 text-xs text-rose-900 font-bold flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>
                WARNING: No adjustment will be made by GSC Instructors once the course has started.
                If you would like professional service, you must reserve in advance for Feb 2nd or
                Feb 3rd above.
              </span>
            </div>

            {form.eventPreferences.russamanoService &&
              form.eventPreferences.russamanoService !== 'Not Needed' && (
                <div>
                  <label className="block text-xs font-semibold text-navy-800 mb-1">
                    Preferred Time Window / Notes for Dr. Russamano (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.eventPreferences.russamanoNotes}
                    onChange={(e) => updatePref('russamanoNotes', e.target.value)}
                    placeholder="e.g. Morning preferred, or specific focus area"
                    className="w-full rounded-xl border border-gold-300 bg-white px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
                  />
                </div>
              )}
          </div>

          {/* EQUIPMENT & TOOLS GRID: GSC Coordinator, Vertex Square, Stan's Hip Calipers */}
          <div
            id="sec-equipment"
            className={`grid grid-cols-1 md:grid-cols-3 gap-4 rounded-2xl transition-all ${
              highlightedSec === 'sec-equipment' ? 'p-2 ring-4 ring-gold-200/70' : ''
            }`}
          >
            {/* GSC Coordinator */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
              <h3 className="text-xs font-bold text-navy-900">GSC Coordinator</h3>
              <div>
                <p className="text-[11px] text-slate-600 mb-1.5">
                  Do you already have a GSC Coordinator?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(['Yes', 'No'] as YesNoPending[]).map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updatePref('hasGscCoordinator', val)}
                      className={`py-2 rounded-lg text-xs font-bold border ${
                        form.eventPreferences.hasGscCoordinator === val
                          ? 'bg-navy-900 text-white border-navy-900'
                          : 'bg-white text-navy-800 border-slate-200'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[11px] text-slate-600 mb-1.5">
                  Want to buy any extra?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(['Yes', 'No'] as YesNoPending[]).map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        updatePref('buyExtraCoordinator', val);
                        updatePref(
                          'extraCoordinatorQty',
                          val === 'Yes' ? form.eventPreferences.extraCoordinatorQty || 1 : 0
                        );
                      }}
                      className={`py-2 rounded-lg text-xs font-bold border ${
                        form.eventPreferences.buyExtraCoordinator === val
                          ? 'bg-gold-600 text-white border-gold-600'
                          : 'bg-white text-navy-800 border-slate-200'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
                {form.eventPreferences.buyExtraCoordinator === 'Yes' && (
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-medium">Qty:</span>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={form.eventPreferences.extraCoordinatorQty || 1}
                      onChange={(e) =>
                        updatePref(
                          'extraCoordinatorQty',
                          Math.max(1, Number(e.target.value) || 1)
                        )
                      }
                      className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-center font-bold bg-white"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Vertex Square */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-bold text-navy-900">Vertex Square</h3>
                <p className="text-[11px] text-slate-500 mt-1">
                  NUCCA radiographic analysis Vertex Square tool. Would you like to order one?
                </p>
              </div>
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  {(['Yes', 'No'] as YesNoPending[]).map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        updatePref('wantVertexSquare', val);
                        updatePref(
                          'vertexSquareQty',
                          val === 'Yes' ? form.eventPreferences.vertexSquareQty || 1 : 0
                        );
                      }}
                      className={`py-2.5 rounded-lg text-xs font-bold border ${
                        form.eventPreferences.wantVertexSquare === val
                          ? val === 'Yes'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-navy-900 text-white border-navy-900'
                          : 'bg-white text-navy-800 border-slate-200'
                      }`}
                    >
                      {val === 'Yes' ? 'Yes, Order' : 'No Thanks'}
                    </button>
                  ))}
                </div>
                {form.eventPreferences.wantVertexSquare === 'Yes' && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-medium">Quantity:</span>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={form.eventPreferences.vertexSquareQty || 1}
                      onChange={(e) =>
                        updatePref('vertexSquareQty', Math.max(1, Number(e.target.value) || 1))
                      }
                      className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-center font-bold bg-white"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Stan's Hip Calipers */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-bold text-navy-900">Stan&apos;s Hip Calipers</h3>
                <p className="text-[11px] text-slate-500 mt-1">
                  Dr. Stanley Dombroski&apos;s precision pelvic alignment hip calipers. Would you like to order?
                </p>
              </div>
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  {(['Yes', 'No'] as YesNoPending[]).map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        updatePref('wantStansHipCalipers', val);
                        updatePref(
                          'stansHipCalipersQty',
                          val === 'Yes' ? form.eventPreferences.stansHipCalipersQty || 1 : 0
                        );
                      }}
                      className={`py-2.5 rounded-lg text-xs font-bold border ${
                        form.eventPreferences.wantStansHipCalipers === val
                          ? val === 'Yes'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-navy-900 text-white border-navy-900'
                          : 'bg-white text-navy-800 border-slate-200'
                      }`}
                    >
                      {val === 'Yes' ? 'Yes, Order' : 'No Thanks'}
                    </button>
                  ))}
                </div>
                {form.eventPreferences.wantStansHipCalipers === 'Yes' && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-medium">Quantity:</span>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={form.eventPreferences.stansHipCalipersQty || 1}
                      onChange={(e) =>
                        updatePref(
                          'stansHipCalipersQty',
                          Math.max(1, Number(e.target.value) || 1)
                        )
                      }
                      className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-center font-bold bg-white"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
          </div>
          )}
        </section>

        {/* SECTION 5: CLINICAL X-RAY CASE UPLOADS (PEER REVIEW & FOR GSC 2027) */}
        <section
          id="sec-case-uploads"
          className={`bg-white rounded-2xl border shadow-card p-6 transition-all ${
            collapsedSections['sec-case-uploads'] ? '' : 'space-y-5'
          } ${
            highlightedSec === 'sec-case-uploads'
              ? 'border-gold-500 ring-4 ring-gold-200/70'
              : 'border-slate-200/80'
          }`}
        >
          <button
            type="button"
            onClick={() => toggleSectionCollapse('sec-case-uploads')}
            className={`w-full flex flex-wrap items-center justify-between gap-2 text-left ${
              collapsedSections['sec-case-uploads'] ? '' : 'border-b border-slate-100 pb-3.5'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-navy-900 text-gold-300 flex items-center justify-center shrink-0">
                <FolderUp className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-navy-900">
                  5. X-Ray Case Uploads (Peer Review &amp; For GSC 2027)
                </h2>
                <p className="text-xs text-slate-500">
                  Certification-style Pre &amp; Post X-ray uploads: unlimited single Pre/Post sets
                  for Peer Review (present once before 1/20/2027) and 1 Pre/Post set for GSC 2027
                  (due 1/15/2027).
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {sectionStatus['sec-case-uploads'] ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Completed
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-navy-50 text-navy-800 text-[11px] font-bold">
                  In Progress
                </span>
              )}
              {collapsedSections['sec-case-uploads'] ? (
                <ChevronDown className="w-4.5 h-4.5 text-slate-400" />
              ) : (
                <ChevronUp className="w-4.5 h-4.5 text-slate-400" />
              )}
            </div>
          </button>

          {!collapsedSections['sec-case-uploads'] && (
          <CaseSubmissionHub
            doctor={doctor}
            allDoctors={doctors}
            currentUserName={currentUserName}
            initialTab={localCaseTab}
            onSave={onSave}
            onNotificationSent={onNotificationSent}
            onSwitchDoctor={
              canSwitchProfile
                ? (targetId) => {
                    onSelectDoctorId(targetId);
                    setTimeout(() => jumpToSection('sec-case-uploads'), 120);
                  }
                : undefined
            }
          />
          )}
        </section>

        {/* SECTION 6: DRAG-AND-DROP PHOTO & VIDEO UPLOAD FOLDER */}
        <section
          id="sec-media-folder"
          className={`bg-white rounded-2xl border shadow-card p-6 transition-all ${
            collapsedSections['sec-media-folder'] ? '' : 'space-y-5'
          } ${
            highlightedSec === 'sec-media-folder'
              ? 'border-gold-500 ring-4 ring-gold-200/70'
              : 'border-slate-200/80'
          }`}
        >
          <button
            type="button"
            onClick={() => toggleSectionCollapse('sec-media-folder')}
            className={`w-full flex flex-wrap items-center justify-between gap-2 text-left ${
              collapsedSections['sec-media-folder'] ? '' : 'border-b border-slate-100 pb-3.5'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-navy-900 text-gold-300 flex items-center justify-center shrink-0">
                <FolderUp className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-navy-900">
                  6. Photo &amp; Video Upload Folder (Drag &amp; Drop)
                </h2>
                <p className="text-xs text-slate-500">
                  Drag &amp; drop clinic photos, portraits, event pictures, adjusting videos, or an
                  entire folder directly into your personal GSC 2027 folder.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="px-2.5 py-1 rounded-full bg-navy-50 text-navy-800 text-xs font-bold">
                {mediaCount} file{mediaCount !== 1 ? 's' : ''}
              </span>
              {collapsedSections['sec-media-folder'] ? (
                <ChevronDown className="w-4.5 h-4.5 text-slate-400" />
              ) : (
                <ChevronUp className="w-4.5 h-4.5 text-slate-400" />
              )}
            </div>
          </button>

          {!collapsedSections['sec-media-folder'] && (
          <div className="space-y-4">
            <div className="rounded-xl bg-gradient-to-r from-amber-50 via-gold-50/70 to-white border border-gold-300 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-navy-950">
                <p className="font-extrabold">
                  GSC 2027 Shared Photos &amp; Videos Folder (Google Drive — No Restrictions)
                </p>
                <p className="text-slate-600 mt-0.5">
                  Uploading event memories, highlight video clips, or photos of instructors &amp;
                  volunteers? Drop them directly into our shared GSC 2027 Google Drive folder!
                </p>
              </div>
              <a
                href={GSC_PHOTOS_DRIVE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-gold-500 hover:bg-gold-600 text-navy-950 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
                Open GSC 2027 Drive Folder
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <MediaUploadFolder
              doctorId={doctor.id}
              doctorName={formatMemberName(form)}
              onSetPortrait={(url) => {
                setPortraitError(false);
                updateField('doctorPhotoUrl', url);
              }}
              onSetOfficePhoto={(url) => {
                setImgError(false);
                updateField('officePhotoUrl', url);
              }}
              onCountChange={setMediaCount}
            />
          </div>
          )}
        </section>

        {/* SECTION 7: REQUIRED READING & AUDIOBOOK ASSIGNMENT */}
        <section
          id="sec-reading"
          className={`bg-white rounded-2xl border shadow-card p-6 transition-all ${
            collapsedSections['sec-reading'] ? '' : 'space-y-5'
          } ${
            highlightedSec === 'sec-reading'
              ? 'border-gold-500 ring-4 ring-gold-200/70'
              : 'border-slate-200/80'
          }`}
        >
          <button
            type="button"
            onClick={() => toggleSectionCollapse('sec-reading')}
            className={`w-full flex items-center justify-between gap-3 text-left ${
              collapsedSections['sec-reading'] ? '' : 'border-b border-slate-100 pb-3.5'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gold-100 text-gold-700 flex items-center justify-center shrink-0">
                <BookOpen className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-navy-900">
                  7. Pre-Course Reading or Listening — “Integrity: Without It, Nothing Works”
                </h2>
                <p className="text-xs text-slate-500">
                  Read the article or listen to the audiobook (up to 2.0x speed), record what you
                  discovered, and sign off by January 15, 2027.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {sectionStatus['sec-reading'] ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Signed Off ✓
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-800 border border-rose-200 text-[11px] font-bold">
                  Due 1/15/2027
                </span>
              )}
              {collapsedSections['sec-reading'] ? (
                <ChevronDown className="w-4.5 h-4.5 text-slate-400" />
              ) : (
                <ChevronUp className="w-4.5 h-4.5 text-slate-400" />
              )}
            </div>
          </button>

          {!collapsedSections['sec-reading'] && (
          <ReadingAssignmentView
            doctors={doctors}
            currentUserEmail={currentUserEmail}
            currentUserName={currentUserName}
            singleDoctorId={doctor.id}
            onSaveReading={onSave}
          />
          )}
        </section>

        {/* SECTION 8: MANDATORY NO-RECORDING & CONFIDENTIALITY CONSENT FORM */}
        <section
          id="sec-recording-consent"
          className={`bg-white rounded-2xl border shadow-card p-6 transition-all ${
            collapsedSections['sec-recording-consent'] ? '' : 'space-y-5'
          } ${
            highlightedSec === 'sec-recording-consent'
              ? 'border-gold-500 ring-4 ring-gold-200/70'
              : 'border-rose-200/90'
          }`}
        >
          <button
            type="button"
            onClick={() => toggleSectionCollapse('sec-recording-consent')}
            className={`w-full flex items-center justify-between gap-3 text-left ${
              collapsedSections['sec-recording-consent'] ? '' : 'border-b border-slate-100 pb-3.5'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0">
                <VideoOff className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-navy-900">
                  8. No-Recording &amp; Confidentiality Consent Form (Audio &amp; Video Prohibited)
                </h2>
                <p className="text-xs text-slate-500 leading-snug">
                  {collapsedSections['sec-recording-consent'] && form.noRecordingConsent?.signedName
                    ? `Signed by ${form.noRecordingConsent.signedName} on ${form.noRecordingConsent.signedDate || 'recorded date'} — click to review or print`
                    : 'Required participant agreement prohibiting any unauthorized audio, video, screen, or AI recording'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {sectionStatus['sec-recording-consent'] ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold whitespace-nowrap">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Signed ✓
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 border border-rose-300 text-[11px] font-bold whitespace-nowrap">
                  Signature Required
                </span>
              )}
              {collapsedSections['sec-recording-consent'] ? (
                <ChevronDown className="w-4.5 h-4.5 text-slate-400" />
              ) : (
                <ChevronUp className="w-4.5 h-4.5 text-slate-400" />
              )}
            </div>
          </button>

          {!collapsedSections['sec-recording-consent'] && (
            <NoRecordingConsentCard
              doctor={form}
              value={form.noRecordingConsent}
              onChange={(next) => updateField('noRecordingConsent', next)}
            />
          )}
        </section>

        {/* Sticky Bottom Auto-Save Bar */}
        <div className="sticky bottom-4 z-30">
          <div className="bg-navy-950/95 backdrop-blur-md text-white rounded-2xl px-5 py-3.5 shadow-xl border border-navy-700/60 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              <p className="font-bold flex items-center gap-2">
                <span>Editing: {formatMemberName(form)}</span>
                {autoSaveStatus === 'saving' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gold-500/20 border border-gold-400/50 text-gold-300 text-[10px] font-bold animate-pulse">
                    Auto-saving...
                  </span>
                )}
                {autoSaveStatus === 'pending' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold">
                    Saving shortly...
                  </span>
                )}
                {autoSaveStatus === 'saved' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] font-bold">
                    <CheckCircle2 className="w-3 h-3" />
                    Auto-saved{lastSavedTime ? ` at ${lastSavedTime}` : ''}
                  </span>
                )}
                {autoSaveStatus === 'error' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/25 border border-rose-400/60 text-rose-200 text-[10px] font-bold">
                    <AlertCircle className="w-3 h-3" />
                    Save failed — click Save Now
                  </span>
                )}
                {autoSaveStatus === 'idle' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 text-navy-200 text-[10px] font-semibold">
                    Auto-save ON
                  </span>
                )}
              </p>
              <p className="text-navy-200 text-[11px] mt-0.5">
                {completion.isComplete
                  ? 'All required fields complete!'
                  : `${completion.missingFields.length} item(s) still remaining · Changes save automatically`}
              </p>
            </div>
            <button
              type="submit"
              disabled={saving || autoSaveStatus === 'saving'}
              className="px-5 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-navy-950 font-bold text-xs inline-flex items-center gap-2 shadow-md transition-colors disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving || autoSaveStatus === 'saving'
                ? 'Saving...'
                : autoSaveStatus === 'saved'
                  ? 'Saved ✓ (Collapse Done)'
                  : 'Save Now'}
            </button>
          </div>
        </div>
      </form>

      {/* Full-Size Photo Confirmation Lightbox */}
      {photoLightbox && (
        <div
          className="fixed inset-0 z-50 bg-navy-950/90 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPhotoLightbox(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50">
              <p className="text-xs sm:text-sm font-bold text-navy-950 truncate">
                {photoLightbox.title}
              </p>
              <button
                type="button"
                onClick={() => setPhotoLightbox(null)}
                className="p-1.5 rounded-lg bg-white hover:bg-slate-200 text-slate-600 transition-colors"
                aria-label="Close full-size photo"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-slate-950 flex items-center justify-center p-4 max-h-[80vh] overflow-auto">
              <img
                src={photoLightbox.url}
                alt={photoLightbox.title}
                className="max-h-[74vh] max-w-full object-contain rounded-lg shadow-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
