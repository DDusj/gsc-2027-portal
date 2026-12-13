import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BellRing,
  CalendarClock,
  Check,
  CheckCircle2,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Link2,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  MessageSquare,
  Plus,
  Presentation,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  Users,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  DoctorCaseSubmissions,
  DoctorOverride,
  DoctorProfile,
  Gsc2027CaseSet,
  GscRemoteSessionStatus,
  PeerGroupReviewStatus,
  PeerReviewCaseSet,
  UploadedXrayRef,
  XraySetFiles,
  XraySlotKey,
} from '../types';
import { GSC_SESSIONS, GSC_WHATSAPP_GROUP_URL } from '../data/gscSessions';
import { getDoctorPeerTeams, isPeerTeamLeader, PEER_REVIEW_DRIVE_FOLDER_URL } from '../data/peerReviewTeams';
import { deleteDoctorMediaFile, formatFileSize, uploadDoctorMediaFile } from '../utils/mediaApi';
import { formatMemberName } from '../utils/doctorHelpers';
import { sendCaseUploadNotification } from '../utils/caseNotifyApi';

interface CaseSubmissionHubProps {
  doctor: DoctorProfile;
  allDoctors: DoctorProfile[];
  currentUserName?: string;
  initialTab?: 'peer_review' | 'gsc_2027';
  onSave: (doctorId: string, patch: DoctorOverride) => Promise<void>;
  onSwitchDoctor?: (doctorId: string) => void;
  onNotificationSent?: () => void;
}

const PRE_SLOTS: { key: XraySlotKey; label: string; short: string; required?: boolean }[] = [
  { key: 'preLateral', label: 'Pre Lateral', short: 'Lateral', required: true },
  { key: 'preNasium', label: 'Pre Nasium', short: 'Nasium', required: true },
  { key: 'preVertex', label: 'Pre Vertex', short: 'Vertex', required: true },
  { key: 'preOther', label: 'Pre Rubric / DICOM', short: 'Analysis / PDF' },
];

const POST_SLOTS: { key: XraySlotKey; label: string; short: string; required?: boolean }[] = [
  { key: 'postLateral', label: 'Post Lateral', short: 'Lateral', required: true },
  { key: 'postNasium', label: 'Post Nasium', short: 'Nasium', required: true },
  { key: 'postVertex', label: 'Post Vertex', short: 'Vertex', required: true },
  { key: 'postOther', label: 'Post Rubric / DICOM', short: 'Analysis / PDF' },
];

const PEER_GROUP_STATUS_OPTIONS: {
  value: PeerGroupReviewStatus;
  label: string;
  badgeClass: string;
}[] = [
  {
    value: 'not_reviewed',
    label: 'Not Reviewed Yet',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  {
    value: 'scheduled',
    label: 'Scheduled with Peer Team',
    badgeClass: 'bg-sky-100 text-sky-900 border-sky-200',
  },
  {
    value: 'discrepancy_resubmit',
    label: 'Discrepancy — Resubmit',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  {
    value: 'reviewed_approved',
    label: 'Reviewed & Approved in Group ✓',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
];

const GSC_REMOTE_STATUS_OPTIONS: {
  value: GscRemoteSessionStatus;
  label: string;
  badgeClass: string;
}[] = [
  {
    value: 'waiting_group_review',
    label: 'Waiting on Group Review',
    badgeClass: 'bg-slate-100 text-slate-500 border-slate-200',
  },
  {
    value: 'ready_for_remote',
    label: 'Ready for GSC Remote Session',
    badgeClass: 'bg-sky-100 text-sky-900 border-sky-200',
  },
  {
    value: 'scheduled_remote',
    label: 'Scheduled for GSC Remote',
    badgeClass: 'bg-indigo-100 text-indigo-900 border-indigo-200',
  },
  {
    value: 'presented_completed',
    label: 'Presented in GSC Remote ✓',
    badgeClass: 'bg-purple-600 text-white border-purple-700',
  },
];

function createEmptyGsc2027Set(setNumber: 1 | 2): Gsc2027CaseSet {
  return {
    setNumber,
    title: `GSC 2027 Case Set #${setNumber}`,
    files: {},
    submitted: false,
    caseHistory: '',
    questionsToGroup: '',
    comments: [],
  };
}

function createNewPeerReviewSet(index: number): PeerReviewCaseSet {
  const now = new Date().toISOString();
  return {
    id: `pr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: `Peer Review Case #${index}`,
    createdAt: now,
    updatedAt: now,
    files: {},
    peerGroupStatus: 'not_reviewed',
    gscRemoteStatus: 'waiting_group_review',
    caseHistory: '',
    questionsToGroup: '',
    comments: [],
  };
}

function normalizeSubmissions(raw?: DoctorCaseSubmissions): DoctorCaseSubmissions {
  const s1 = raw?.gsc2027Sets?.[0]
    ? { ...createEmptyGsc2027Set(1), ...raw.gsc2027Sets[0], setNumber: 1 as const }
    : createEmptyGsc2027Set(1);
  const s2 = raw?.gsc2027Sets?.[1]
    ? { ...createEmptyGsc2027Set(2), ...raw.gsc2027Sets[1], setNumber: 2 as const }
    : createEmptyGsc2027Set(2);
  return {
    teamWhatsappUrl: raw?.teamWhatsappUrl || '',
    presentationCompletedOverride: raw?.presentationCompletedOverride,
    presentationCompletedDate: raw?.presentationCompletedDate,
    peerReviewSets: Array.isArray(raw?.peerReviewSets) ? raw!.peerReviewSets : [],
    gsc2027Sets: [s1, s2],
  };
}

function daysUntil(isoDate: string): number {
  const target = new Date(`${isoDate}T23:59:59-07:00`).getTime();
  return Math.max(0, Math.ceil((target - Date.now()) / (1000 * 60 * 60 * 24)));
}

function countPrePost(files: XraySetFiles) {
  const preCount = (['preLateral', 'preNasium', 'preVertex', 'preOther'] as XraySlotKey[]).filter(
    (k) => Boolean(files[k])
  ).length;
  const postCount = (
    ['postLateral', 'postNasium', 'postVertex', 'postOther'] as XraySlotKey[]
  ).filter((k) => Boolean(files[k])).length;
  const preCore = (['preLateral', 'preNasium', 'preVertex'] as XraySlotKey[]).filter((k) =>
    Boolean(files[k])
  ).length;
  const postCore = (['postLateral', 'postNasium', 'postVertex'] as XraySlotKey[]).filter((k) =>
    Boolean(files[k])
  ).length;
  return { preCount, postCount, preCore, postCore, hasBothPreAndPost: preCount > 0 && postCount > 0 };
}

function isImageRef(ref: UploadedXrayRef) {
  if (ref.contentType.startsWith('image/')) return true;
  return /\.(jpe?g|png|webp|gif)$/i.test(ref.fileName);
}

interface XraySlotCardProps {
  slotLabel: string;
  slotShort: string;
  required?: boolean;
  fileRef?: UploadedXrayRef;
  uploadingPct?: number;
  tone: 'pre' | 'post';
  onUploadFile: (file: File) => void;
  onRemoveFile: () => void;
  onPreview: (ref: UploadedXrayRef) => void;
}

const XraySlotCard: React.FC<XraySlotCardProps> = ({
  slotLabel,
  slotShort,
  required,
  fileRef,
  uploadingPct,
  tone,
  onUploadFile,
  onRemoveFile,
  onPreview,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) onUploadFile(f);
  };

  const borderTone =
    tone === 'pre'
      ? dragging
        ? 'border-sky-500 bg-sky-50'
        : fileRef
          ? 'border-sky-200 bg-white'
          : 'border-slate-200 bg-slate-50/60 hover:border-sky-300'
      : dragging
        ? 'border-emerald-500 bg-emerald-50'
        : fileRef
          ? 'border-emerald-200 bg-white'
          : 'border-slate-200 bg-slate-50/60 hover:border-emerald-300';

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`rounded-xl border-2 border-dashed p-2.5 transition-all flex flex-col justify-between min-h-[132px] ${borderTone}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.dcm,.dicom,.pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onUploadFile(f);
          e.target.value = '';
        }}
      />

      <div className="flex items-center justify-between gap-1 mb-1.5">
        <span className="text-[11px] font-bold text-navy-900 truncate">
          {slotShort}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </span>
        {fileRef && (
          <span
            className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold ${
              tone === 'pre' ? 'bg-sky-100 text-sky-800' : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            Uploaded ✓
          </span>
        )}
      </div>

      {typeof uploadingPct === 'number' ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-1.5 py-3">
          <Loader2 className="w-5 h-5 animate-spin text-navy-600" />
          <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full bg-navy-900 transition-all"
              style={{ width: `${uploadingPct}%` }}
            />
          </div>
          <span className="text-[10px] font-bold text-slate-600">{uploadingPct}%</span>
        </div>
      ) : fileRef ? (
        <div className="space-y-1.5">
          {isImageRef(fileRef) ? (
            <button
              type="button"
              onClick={() => onPreview(fileRef)}
              className="relative w-full h-20 rounded-lg overflow-hidden bg-slate-900 group block"
            >
              <img
                src={fileRef.url}
                alt={slotLabel}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
              />
              <span className="absolute inset-0 bg-black/0 group-hover:bg-black/35 flex items-center justify-center transition-colors">
                <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
              </span>
            </button>
          ) : (
            <div className="w-full h-20 rounded-lg bg-navy-950/90 text-white flex flex-col items-center justify-center p-2 text-center">
              <FileText className="w-5 h-5 text-gold-400 mb-1" />
              <span className="text-[9.5px] font-semibold truncate w-full">{fileRef.fileName}</span>
              <span className="text-[8.5px] text-slate-300">
                {formatFileSize(fileRef.sizeBytes)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-1 text-[10px]">
            <span className="text-slate-500 truncate flex-1" title={fileRef.fileName}>
              {fileRef.fileName}
            </span>
            <div className="flex items-center gap-0.5 shrink-0">
              <a
                href={`${fileRef.url}?download=1`}
                download={fileRef.fileName}
                title="Download"
                className="p-1 rounded text-slate-500 hover:text-navy-900 hover:bg-slate-100"
              >
                <Download className="w-3 h-3" />
              </a>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                title="Replace file"
                className="p-1 rounded text-slate-500 hover:text-navy-900 hover:bg-slate-100"
              >
                <CloudUpload className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={onRemoveFile}
                title="Remove file"
                className="p-1 rounded text-rose-500 hover:text-rose-700 hover:bg-rose-50"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex-1 flex flex-col items-center justify-center text-center py-3 rounded-lg hover:bg-white/70 transition-colors cursor-pointer"
        >
          <CloudUpload className="w-5 h-5 text-slate-400 mb-1" />
          <span className="text-[10.5px] font-semibold text-navy-800">Drop or Upload</span>
          <span className="text-[9px] text-slate-400">JPG, PNG, DICOM, PDF</span>
        </button>
      )}
    </div>
  );
};

export const CaseSubmissionHub: React.FC<CaseSubmissionHubProps> = ({
  doctor,
  allDoctors,
  currentUserName,
  initialTab,
  onSave,
  onSwitchDoctor,
  onNotificationSent,
}) => {
  const [activeTab, setActiveTab] = useState<'peer_review' | 'gsc_2027'>(
    initialTab || 'peer_review'
  );
  const [data, setData] = useState<DoctorCaseSubmissions>(() =>
    normalizeSubmissions(doctor.caseSubmissions)
  );
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [slotProgress, setSlotProgress] = useState<Record<string, number>>({});
  const [previewRef, setPreviewRef] = useState<UploadedXrayRef | null>(null);
  const [editingWhatsapp, setEditingWhatsapp] = useState(false);
  const [whatsappDraft, setWhatsappDraft] = useState(doctor.caseSubmissions?.teamWhatsappUrl || '');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [notifyModal, setNotifyModal] = useState<{
    category: 'peer' | 'gsc2027';
    targetId: string | 1 | 2;
    setTitle: string;
    files: XraySetFiles;
    caseHistory: string;
    questionsToGroup: string;
    lastUploadedFileName?: string;
  } | null>(null);
  const [copiedWhatsapp, setCopiedWhatsapp] = useState(false);
  const [copiedEmailBody, setCopiedEmailBody] = useState(false);

  React.useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  // Sync local state when switching doctors
  React.useEffect(() => {
    const norm = normalizeSubmissions(doctor.caseSubmissions);
    setData(norm);
    setWhatsappDraft(norm.teamWhatsappUrl || '');
    setEditingWhatsapp(false);
    setUploadError(null);
    setSavedToast(null);
    setNotifyModal(null);
  }, [doctor.id, doctor.caseSubmissions]);

  const peerTeams = useMemo(() => getDoctorPeerTeams(doctor.id), [doctor.id]);

  // Compute all notification recipients: Peer Review Team Members + GSC Director & Instructors
  const notificationRecipients = useMemo(() => {
    const teamMemberIds = new Set<string>();
    for (const t of peerTeams) {
      for (const mid of t.memberIds) {
        if (mid !== doctor.id) teamMemberIds.add(mid);
      }
    }
    const teammates = allDoctors.filter((d) => teamMemberIds.has(d.id));
    const faculty = allDoctors.filter(
      (d) =>
        d.id !== doctor.id &&
        (d.credential === 'GSC Director' || d.credential === 'GSC Instructor')
    );
    const seenIds = new Set<string>();
    const allRecipients: DoctorProfile[] = [];
    for (const d of [...teammates, ...faculty]) {
      if (!seenIds.has(d.id)) {
        seenIds.add(d.id);
        allRecipients.push(d);
      }
    }
    const emails = Array.from(
      new Set(allRecipients.map((d) => d.email.trim()).filter((e) => e.includes('@')))
    );
    return {
      teammates,
      faculty,
      allRecipients,
      recipientIds: allRecipients.map((d) => d.id),
      recipientEmails: emails,
    };
  }, [peerTeams, allDoctors, doctor.id]);

  const ALL_SLOT_LABELS: Record<XraySlotKey, string> = {
    preLateral: 'Pre Lateral',
    preNasium: 'Pre Nasium',
    preVertex: 'Pre Vertex',
    preOther: 'Pre Rubric / Analysis',
    postLateral: 'Post Lateral',
    postNasium: 'Post Nasium',
    postVertex: 'Post Vertex',
    postOther: 'Post Rubric / Analysis',
  };

  const buildSharePackage = (info: {
    category: 'peer' | 'gsc2027';
    setTitle: string;
    files: XraySetFiles;
    caseHistory: string;
    questionsToGroup: string;
  }) => {
    const origin = window.location.origin;
    const catParam = info.category === 'peer' ? 'peer_review' : 'gsc_2027';
    const catLabel = info.category === 'peer' ? 'Peer Review' : 'GSC 2027';
    const portalUrl = `${origin}${window.location.pathname}#/edit/${doctor.id}?section=case-uploads&tab=${catParam}`;
    const uploadedFiles = (Object.keys(ALL_SLOT_LABELS) as XraySlotKey[])
      .filter((k) => Boolean(info.files[k]))
      .map((k) => ({
        label: ALL_SLOT_LABELS[k],
        fileName: info.files[k]!.fileName,
        url: info.files[k]!.url.startsWith('http')
          ? info.files[k]!.url
          : `${origin}${info.files[k]!.url}`,
      }));

    const docName = formatMemberName(doctor);
    const subject = `[GSC 2027] ${catLabel} X-Rays Uploaded — ${docName} (${info.setTitle})`;

    const fileLines = uploadedFiles.map((f) => `• ${f.label}: ${f.url}`).join('\n');
    const notesBlock = [
      info.caseHistory.trim() ? `Case History:\n${info.caseHistory.trim()}` : '',
      info.questionsToGroup.trim() ? `Questions to the Group:\n${info.questionsToGroup.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const emailBody = [
      `Hi Team & GSC Instructors/Director,`,
      ``,
      `${docName} has uploaded ${catLabel} X-rays (${info.setTitle}) on the GSC 2027 Doctor Portal.`,
      ``,
      `Direct Case Review Link:`,
      portalUrl,
      uploadedFiles.length > 0 ? `\nUploaded X-Ray File Links (${uploadedFiles.length}):\n${fileLines}` : '',
      notesBlock ? `\n${notesBlock}` : '',
      ``,
      `Please review when you have a moment, and let's coordinate in our WhatsApp mini group!`,
    ]
      .filter((line) => line !== '')
      .join('\n');

    const whatsappMsg = [
      `Hi team! I just uploaded my ${catLabel} X-rays (${info.setTitle}) on the GSC 2027 Portal (${uploadedFiles.length} file${uploadedFiles.length !== 1 ? 's' : ''}).`,
      `Please review here:`,
      portalUrl,
      info.questionsToGroup.trim() ? `Questions: ${info.questionsToGroup.trim()}` : '',
      `Thank you! — ${docName}`,
    ]
      .filter(Boolean)
      .join('\n');

    const toParam = notificationRecipients.recipientEmails.join(',');
    const mailtoUrl = `mailto:${encodeURIComponent(toParam)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(emailBody)}`;
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(toParam)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(emailBody)}`;

    return {
      catLabel,
      portalUrl,
      uploadedFiles,
      subject,
      emailBody,
      whatsappMsg,
      mailtoUrl,
      gmailUrl,
    };
  };

  const dispatchPortalNotification = async (info: {
    category: 'peer' | 'gsc2027';
    setTitle: string;
    files: XraySetFiles;
    caseHistory: string;
    questionsToGroup: string;
  }) => {
    const pkg = buildSharePackage(info);
    await sendCaseUploadNotification({
      doctorId: doctor.id,
      doctorName: formatMemberName(doctor),
      category: info.category === 'peer' ? 'peer_review' : 'gsc_2027',
      setTitle: info.setTitle,
      portalUrl: pkg.portalUrl,
      files: pkg.uploadedFiles,
      recipientIds: notificationRecipients.recipientIds,
      recipientEmails: notificationRecipients.recipientEmails,
    });
    onNotificationSent?.();
  };

  // Determine Presentation Completion status from BOTH Sessions tracker AND Peer Review submissions
  const presentationRecord = useMemo(() => {
    const pastSessions = (doctor.casePresentedSessions || [])
      .map((sid) => GSC_SESSIONS.find((s) => s.id === sid))
      .filter((s): s is NonNullable<typeof s> => Boolean(s && !s.upcoming));

    const upcomingSessions = (doctor.casePresentedSessions || [])
      .map((sid) => GSC_SESSIONS.find((s) => s.id === sid))
      .filter((s): s is NonNullable<typeof s> => Boolean(s && s.upcoming));

    const completedPeerSet = data.peerReviewSets.find(
      (s) => s.gscRemoteStatus === 'presented_completed'
    );

    const isCompleted =
      Boolean(data.presentationCompletedOverride) ||
      pastSessions.length > 0 ||
      Boolean(completedPeerSet);

    const isScheduled =
      !isCompleted &&
      (upcomingSessions.length > 0 ||
        data.peerReviewSets.some((s) => s.gscRemoteStatus === 'scheduled_remote'));

    return {
      isCompleted,
      isScheduled,
      pastLabels: pastSessions.map((s) => `${s.shortLabel} (${s.displayDate})`),
      upcomingLabels: upcomingSessions.map((s) => `${s.shortLabel} (${s.displayDate})`),
    };
  }, [doctor.casePresentedSessions, data.peerReviewSets, data.presentationCompletedOverride]);

  const gsc2027PrimarySet = data.gsc2027Sets[0];
  const gsc2027SetReady = useMemo(() => {
    const counts = countPrePost(gsc2027PrimarySet.files);
    return gsc2027PrimarySet.submitted || counts.hasBothPreAndPost;
  }, [gsc2027PrimarySet]);

  const daysToPresentationDeadline = daysUntil('2027-01-20');
  const daysToGsc2027Deadline = daysUntil('2027-01-15');

  const persist = async (next: DoctorCaseSubmissions, message?: string) => {
    setData(next);
    setSaving(true);
    setUploadError(null);
    try {
      await onSave(doctor.id, { caseSubmissions: next });
      if (message) {
        setSavedToast(message);
        setTimeout(() => setSavedToast(null), 2600);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  // --- Peer Review Handlers ---
  const handleAddPeerReviewSet = async () => {
    const nextSet = createNewPeerReviewSet(data.peerReviewSets.length + 1);
    const next: DoctorCaseSubmissions = {
      ...data,
      peerReviewSets: [nextSet, ...data.peerReviewSets],
    };
    await persist(next, `Created ${nextSet.title} (1 Pre & Post set)`);
  };

  const handleDeletePeerReviewSet = async (setId: string) => {
    const target = data.peerReviewSets.find((s) => s.id === setId);
    if (!target) return;
    if (!window.confirm(`Delete "${target.title}" and its uploaded X-ray files?`)) return;
    // Delete underlying D1 media files
    for (const ref of Object.values(target.files)) {
      if (ref?.mediaId) {
        await deleteDoctorMediaFile(ref.mediaId);
      }
    }
    const next: DoctorCaseSubmissions = {
      ...data,
      peerReviewSets: data.peerReviewSets.filter((s) => s.id !== setId),
    };
    await persist(next, 'Removed Peer Review set');
  };

  const updatePeerSetLocal = (setId: string, patch: Partial<PeerReviewCaseSet>) => {
    setData((prev) => ({
      ...prev,
      peerReviewSets: prev.peerReviewSets.map((s) =>
        s.id === setId ? { ...s, ...patch, updatedAt: new Date().toISOString() } : s
      ),
    }));
  };

  const savePeerSetField = async (
    setId: string,
    patch: Partial<PeerReviewCaseSet>,
    toast?: string
  ) => {
    const next: DoctorCaseSubmissions = {
      ...data,
      peerReviewSets: data.peerReviewSets.map((s) => {
        if (s.id !== setId) return s;
        const merged = { ...s, ...patch, updatedAt: new Date().toISOString() };
        // Auto-unlock or lock GSC Remote status based on Group Review status
        if (
          patch.peerGroupStatus === 'reviewed_approved' &&
          merged.gscRemoteStatus === 'waiting_group_review'
        ) {
          merged.gscRemoteStatus = 'ready_for_remote';
        }
        if (
          patch.peerGroupStatus &&
          patch.peerGroupStatus !== 'reviewed_approved' &&
          merged.gscRemoteStatus === 'ready_for_remote'
        ) {
          merged.gscRemoteStatus = 'waiting_group_review';
        }
        return merged;
      }),
    };
    await persist(next, toast);
  };

  const handleUploadSlot = async (
    category: 'peer' | 'gsc2027',
    targetId: string | 1 | 2,
    slotKey: XraySlotKey,
    file: File
  ) => {
    const progressKey = `${category}:${targetId}:${slotKey}`;
    setUploadError(null);
    setSlotProgress((prev) => ({ ...prev, [progressKey]: 5 }));
    try {
      const folderName =
        category === 'peer'
          ? `XRay:PeerReview:${targetId}`
          : `XRay:GSC2027:Set${targetId}`;

      const uploaded = await uploadDoctorMediaFile({
        doctorId: doctor.id,
        folderName,
        file,
        onProgress: (pct) => {
          setSlotProgress((prev) => ({ ...prev, [progressKey]: pct }));
        },
      });

      const ref: UploadedXrayRef = {
        mediaId: uploaded.id,
        fileName: uploaded.fileName,
        url: uploaded.url,
        contentType: uploaded.contentType,
        sizeBytes: uploaded.sizeBytes,
        uploadedAt: uploaded.uploadedAt,
      };

      if (category === 'peer') {
        const setId = String(targetId);
        const existing = data.peerReviewSets.find((s) => s.id === setId)?.files[slotKey];
        if (existing?.mediaId) {
          await deleteDoctorMediaFile(existing.mediaId);
        }
        const next: DoctorCaseSubmissions = {
          ...data,
          peerReviewSets: data.peerReviewSets.map((s) =>
            s.id === setId
              ? {
                  ...s,
                  files: { ...s.files, [slotKey]: ref },
                  updatedAt: new Date().toISOString(),
                }
              : s
          ),
        };
        await persist(next, `Uploaded ${file.name} · Team & Faculty alerted`);
        const updatedSet = next.peerReviewSets.find((s) => s.id === setId);
        if (updatedSet) {
          void dispatchPortalNotification({
            category: 'peer',
            setTitle: updatedSet.title,
            files: updatedSet.files,
            caseHistory: updatedSet.caseHistory,
            questionsToGroup: updatedSet.questionsToGroup,
          });
          setNotifyModal({
            category: 'peer',
            targetId: setId,
            setTitle: updatedSet.title,
            files: updatedSet.files,
            caseHistory: updatedSet.caseHistory,
            questionsToGroup: updatedSet.questionsToGroup,
            lastUploadedFileName: file.name,
          });
        }
      } else {
        const setNum = targetId as 1 | 2;
        const idx = setNum - 1;
        const existing = data.gsc2027Sets[idx].files[slotKey];
        if (existing?.mediaId) {
          await deleteDoctorMediaFile(existing.mediaId);
        }
        const nextSets: [Gsc2027CaseSet, Gsc2027CaseSet] = [...data.gsc2027Sets] as [
          Gsc2027CaseSet,
          Gsc2027CaseSet,
        ];
        nextSets[idx] = {
          ...nextSets[idx],
          files: { ...nextSets[idx].files, [slotKey]: ref },
          updatedAt: new Date().toISOString(),
        };
        await persist({ ...data, gsc2027Sets: nextSets }, `Uploaded ${file.name} · Team & Faculty alerted`);
        const updatedSet = nextSets[idx];
        void dispatchPortalNotification({
          category: 'gsc2027',
          setTitle: updatedSet.title,
          files: updatedSet.files,
          caseHistory: updatedSet.caseHistory,
          questionsToGroup: updatedSet.questionsToGroup,
        });
        setNotifyModal({
          category: 'gsc2027',
          targetId: setNum,
          setTitle: updatedSet.title,
          files: updatedSet.files,
          caseHistory: updatedSet.caseHistory,
          questionsToGroup: updatedSet.questionsToGroup,
          lastUploadedFileName: file.name,
        });
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setSlotProgress((prev) => {
        const copy = { ...prev };
        delete copy[progressKey];
        return copy;
      });
    }
  };

  const handleRemoveSlot = async (
    category: 'peer' | 'gsc2027',
    targetId: string | 1 | 2,
    slotKey: XraySlotKey
  ) => {
    if (category === 'peer') {
      const setId = String(targetId);
      const existing = data.peerReviewSets.find((s) => s.id === setId)?.files[slotKey];
      if (existing?.mediaId) await deleteDoctorMediaFile(existing.mediaId);
      const next: DoctorCaseSubmissions = {
        ...data,
        peerReviewSets: data.peerReviewSets.map((s) => {
          if (s.id !== setId) return s;
          const files = { ...s.files };
          delete files[slotKey];
          return { ...s, files, updatedAt: new Date().toISOString() };
        }),
      };
      await persist(next, 'File removed');
    } else {
      const idx = (targetId as 1 | 2) - 1;
      const existing = data.gsc2027Sets[idx].files[slotKey];
      if (existing?.mediaId) await deleteDoctorMediaFile(existing.mediaId);
      const nextSets: [Gsc2027CaseSet, Gsc2027CaseSet] = [...data.gsc2027Sets] as [
        Gsc2027CaseSet,
        Gsc2027CaseSet,
      ];
      const files = { ...nextSets[idx].files };
      delete files[slotKey];
      nextSets[idx] = { ...nextSets[idx], files, updatedAt: new Date().toISOString() };
      await persist({ ...data, gsc2027Sets: nextSets }, 'File removed');
    }
  };

  const updateGsc2027Local = (setNum: 1 | 2, patch: Partial<Gsc2027CaseSet>) => {
    setData((prev) => {
      const nextSets: [Gsc2027CaseSet, Gsc2027CaseSet] = [...prev.gsc2027Sets] as [
        Gsc2027CaseSet,
        Gsc2027CaseSet,
      ];
      nextSets[setNum - 1] = {
        ...nextSets[setNum - 1],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      return { ...prev, gsc2027Sets: nextSets };
    });
  };

  const saveGsc2027Field = async (
    setNum: 1 | 2,
    patch: Partial<Gsc2027CaseSet>,
    toast?: string
  ) => {
    const nextSets: [Gsc2027CaseSet, Gsc2027CaseSet] = [...data.gsc2027Sets] as [
      Gsc2027CaseSet,
      Gsc2027CaseSet,
    ];
    nextSets[setNum - 1] = {
      ...nextSets[setNum - 1],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    await persist({ ...data, gsc2027Sets: nextSets }, toast);
  };

  const handleAddComment = async (category: 'peer' | 'gsc2027', keyId: string | 1 | 2) => {
    const draftKey = `${category}:${keyId}`;
    const text = (commentDrafts[draftKey] || '').trim();
    if (!text) return;
    const entry = {
      id: `c_${Date.now()}`,
      author: currentUserName || formatMemberName(doctor),
      text,
      createdAt: new Date().toISOString(),
    };

    if (category === 'peer') {
      const setId = String(keyId);
      const next: DoctorCaseSubmissions = {
        ...data,
        peerReviewSets: data.peerReviewSets.map((s) =>
          s.id === setId ? { ...s, comments: [...(s.comments || []), entry] } : s
        ),
      };
      setCommentDrafts((prev) => ({ ...prev, [draftKey]: '' }));
      await persist(next, 'Comment posted');
    } else {
      const idx = (keyId as 1 | 2) - 1;
      const nextSets: [Gsc2027CaseSet, Gsc2027CaseSet] = [...data.gsc2027Sets] as [
        Gsc2027CaseSet,
        Gsc2027CaseSet,
      ];
      nextSets[idx] = {
        ...nextSets[idx],
        comments: [...(nextSets[idx].comments || []), entry],
      };
      setCommentDrafts((prev) => ({ ...prev, [draftKey]: '' }));
      await persist({ ...data, gsc2027Sets: nextSets }, 'Comment posted');
    }
  };

  const defaultTeamWhatsapp = peerTeams[0]?.defaultWhatsappUrl || GSC_WHATSAPP_GROUP_URL;
  const activeWhatsappUrl = data.teamWhatsappUrl?.trim() || defaultTeamWhatsapp;
  const hasDedicatedTeamWhatsapp = Boolean(
    data.teamWhatsappUrl?.trim() || peerTeams[0]?.defaultWhatsappUrl
  );

  return (
    <div className="space-y-5">
      {/* Top Status & Category Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('peer_review')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold inline-flex items-center gap-2 transition-all ${
              activeTab === 'peer_review'
                ? 'bg-navy-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-navy-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            1. Peer Review
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                activeTab === 'peer_review'
                  ? 'bg-gold-500 text-navy-950'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {data.peerReviewSets.length} {data.peerReviewSets.length === 1 ? 'set' : 'sets'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('gsc_2027')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold inline-flex items-center gap-2 transition-all ${
              activeTab === 'gsc_2027'
                ? 'bg-navy-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-navy-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            2. For GSC 2027
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                gsc2027SetReady
                  ? 'bg-emerald-500 text-white'
                  : activeTab === 'gsc_2027'
                    ? 'bg-amber-400 text-navy-950'
                    : 'bg-slate-200 text-slate-700'
              }`}
            >
              {gsc2027SetReady ? '1/1 ready ✓' : '0/1 set'}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {saving && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-700">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Saving…
            </span>
          )}
          {savedToast && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
              <Check className="w-3.5 h-3.5" />
              {savedToast}
            </span>
          )}
        </div>
      </div>

      {uploadError && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {/* ================================================================= */}
      {/* CATEGORY 1: PEER REVIEW (1 Set Pre & Post Only · Unlimited)        */}
      {/* ================================================================= */}
      {activeTab === 'peer_review' && (
        <div className="space-y-5">
          {/* Presentation Requirement Banner (Before 1/20/2027) */}
          <div
            className={`rounded-2xl border-2 p-4 flex flex-wrap items-center justify-between gap-3 ${
              presentationRecord.isCompleted
                ? 'bg-emerald-50/70 border-emerald-300'
                : presentationRecord.isScheduled
                  ? 'bg-indigo-50/70 border-indigo-300'
                  : 'bg-amber-50/70 border-amber-300'
            }`}
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider ${
                    presentationRecord.isCompleted
                      ? 'bg-emerald-600 text-white'
                      : presentationRecord.isScheduled
                        ? 'bg-indigo-600 text-white'
                        : 'bg-rose-600 text-white'
                  }`}
                >
                  <Presentation className="w-3.5 h-3.5" />
                  {presentationRecord.isCompleted
                    ? 'Presentation Completed ✓'
                    : presentationRecord.isScheduled
                      ? 'Presentation Scheduled'
                      : 'Presentation Not Completed Yet'}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-slate-200 text-navy-900 text-[10.5px] font-bold">
                  <CalendarClock className="w-3 h-3 text-rose-600" />
                  Deadline: Jan 20, 2027 ({daysToPresentationDeadline}d left)
                </span>
              </div>

              <p className="text-xs sm:text-sm text-navy-950 font-semibold">
                {presentationRecord.isCompleted
                  ? `${formatMemberName(doctor)} has completed their GSC case presentation${
                      presentationRecord.pastLabels.length > 0
                        ? ` (${presentationRecord.pastLabels.join(', ')})`
                        : ''
                    }.`
                  : presentationRecord.isScheduled
                    ? `${formatMemberName(doctor)} is scheduled to present on ${presentationRecord.upcomingLabels.join(', ')}.`
                    : `Every doctor must present at least one case before January 20, 2027. Complete Peer Review in your team first, then present on a GSC Remote Session.`}
              </p>
            </div>

            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-navy-900 cursor-pointer hover:bg-slate-50 shrink-0">
              <input
                type="checkbox"
                checked={presentationRecord.isCompleted}
                onChange={(e) =>
                  persist(
                    {
                      ...data,
                      presentationCompletedOverride: e.target.checked,
                      presentationCompletedDate: e.target.checked
                        ? new Date().toISOString().slice(0, 10)
                        : '',
                    },
                    e.target.checked
                      ? 'Marked Presentation Completed ✓'
                      : 'Updated presentation record'
                  )
                }
                className="w-4 h-4 accent-emerald-600 rounded"
              />
              Mark Presentation Done
            </label>
          </div>

          {/* Peer Review Team Members + WhatsApp Group Link */}
          <div className="rounded-2xl bg-slate-50/90 border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-navy-700 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-gold-600" />
                  {peerTeams.length > 0
                    ? peerTeams.map((t) => t.name).join(' & ')
                    : 'Peer Review Team Assignment'}
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  All Peer Review X-ray sets <strong>must be reviewed in your group first</strong>{' '}
                  before presenting on a GSC Remote Session. Click a teammate to review their
                  uploads.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={activeWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  {hasDedicatedTeamWhatsapp
                    ? `${peerTeams[0]?.name || 'Team'} WhatsApp`
                    : 'GSC WhatsApp Group'}
                  <ExternalLink className="w-3 h-3 opacity-80" />
                </a>

                <button
                  type="button"
                  onClick={() => setEditingWhatsapp((v) => !v)}
                  className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-[11px] font-bold text-navy-800 inline-flex items-center gap-1"
                >
                  <Link2 className="w-3 h-3" />
                  {data.teamWhatsappUrl ? 'Edit Group Link' : 'Set Team WhatsApp URL'}
                </button>

                <a
                  href={PEER_REVIEW_DRIVE_FOLDER_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1"
                >
                  <FolderOpen className="w-3 h-3 text-gold-600" />
                  Drive Archive
                  <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                </a>
              </div>
            </div>

            {editingWhatsapp && (
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                <input
                  type="url"
                  value={whatsappDraft}
                  onChange={(e) => setWhatsappDraft(e.target.value)}
                  placeholder="https://chat.whatsapp.com/..."
                  className="flex-1 min-w-[240px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await persist(
                      { ...data, teamWhatsappUrl: whatsappDraft.trim() },
                      'Saved Team WhatsApp link'
                    );
                    setEditingWhatsapp(false);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  Save Link
                </button>
                <button
                  type="button"
                  onClick={() => setEditingWhatsapp(false)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-200 text-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
              </div>
            )}

            {/* Teammate Cards */}
            {peerTeams.length > 0 ? (
              <div className="space-y-2">
                {peerTeams.map((team) => (
                  <div key={team.teamNumber} className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-navy-900 text-gold-300 text-[10px] font-extrabold uppercase">
                      Team {team.teamNumber}
                    </span>
                    {team.memberIds.map((mid) => {
                      const m = allDoctors.find((d) => d.id === mid);
                      if (!m) return null;
                      const isSelf = m.id === doctor.id;
                      const memberPresented =
                        (m.casePresentedSessions || []).some(
                          (sid) => !GSC_SESSIONS.find((s) => s.id === sid)?.upcoming
                        ) ||
                        Boolean(m.caseSubmissions?.presentationCompletedOverride) ||
                        (m.caseSubmissions?.peerReviewSets || []).some(
                          (s) => s.gscRemoteStatus === 'presented_completed'
                        );
                      return (
                        <button
                          key={mid}
                          type="button"
                          disabled={isSelf || !onSwitchDoctor}
                          onClick={() => !isSelf && onSwitchDoctor?.(m.id)}
                          className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs transition-all ${
                            isSelf
                              ? 'bg-gold-50 border-gold-300 text-navy-950 font-bold cursor-default'
                              : 'bg-white border-slate-200 hover:border-navy-400 hover:bg-navy-50/40 text-navy-900 font-semibold cursor-pointer'
                          }`}
                        >
                          {m.doctorPhotoUrl ? (
                            <img
                              src={m.doctorPhotoUrl}
                              alt={formatMemberName(m)}
                              className="w-6 h-6 rounded-full object-cover object-top border border-slate-200"
                            />
                          ) : (
                            <span className="w-6 h-6 rounded-full bg-navy-100 text-navy-800 text-[10px] font-bold flex items-center justify-center">
                              {m.firstName[0]}
                              {m.lastName[0]}
                            </span>
                          )}
                          <span>
                            {formatMemberName(m)}
                            {isSelf ? ' (You)' : ''}
                          </span>
                          {team.leaderIds.includes(m.id) && (
                            <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[9px] font-extrabold whitespace-nowrap">
                              ★ Team Leader
                            </span>
                          )}
                          {memberPresented && (
                            <span
                              title="Completed GSC Presentation"
                              className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 text-[9px] font-extrabold"
                            >
                              Presented ✓
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic">
                Not yet assigned to Peer Review Teams 1–9 — coordinate in the main GSC 2027 WhatsApp
                group above.
              </p>
            )}

            {/* 4-step workflow mini bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200/80 text-[10.5px]">
              {[
                { step: '1', label: 'Upload 1 Pre & Post Set' },
                { step: '2', label: 'Team Peer Review First' },
                { step: '3', label: 'Discuss ASC & Notes' },
                { step: '4', label: 'Present on GSC Remote' },
              ].map((st) => (
                <div
                  key={st.step}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/80 text-slate-700 font-semibold"
                >
                  <span className="w-4 h-4 rounded-full bg-navy-900 text-gold-300 text-[9.5px] font-extrabold flex items-center justify-center shrink-0">
                    {st.step}
                  </span>
                  <span className="truncate">{st.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Unlimited Peer Review Upload Header + Add Button */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-navy-950">
                Peer Review Uploads (1 Set of Pre &amp; Post per Upload · Unlimited)
              </h3>
              <p className="text-xs text-slate-500">
                Upload as many single Pre &amp; Post sets as you want for peer review with your
                team.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddPeerReviewSet}
              className="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4 text-gold-300" />
              Add New Peer Review Set
            </button>
          </div>

          {data.peerReviewSets.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-8 text-center space-y-3">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-navy-900 text-gold-300 flex items-center justify-center">
                <CloudUpload className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-navy-950">No Peer Review X-Ray Sets Yet</p>
                <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                  Click below to create a Peer Review submission containing{' '}
                  <strong>1 set of Pre &amp; Post X-rays</strong> (Lateral, Nasium, Vertex +
                  optional Rubric/DICOM), short case history, and questions for your peer team.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddPeerReviewSet}
                className="px-4 py-2 rounded-xl bg-gold-500 hover:bg-gold-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                Start First Peer Review Set
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {data.peerReviewSets.map((prSet, idx) => {
                const counts = countPrePost(prSet.files);
                const groupApproved = prSet.peerGroupStatus === 'reviewed_approved';
                const draftKey = `peer:${prSet.id}`;

                return (
                  <div
                    key={prSet.id}
                    className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
                  >
                    {/* Card Header */}
                    <div className="bg-navy-950 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span className="px-2 py-0.5 rounded bg-gold-500 text-navy-950 text-[10px] font-extrabold">
                          #{data.peerReviewSets.length - idx}
                        </span>
                        <input
                          type="text"
                          value={prSet.title}
                          onChange={(e) => updatePeerSetLocal(prSet.id, { title: e.target.value })}
                          onBlur={() =>
                            savePeerSetField(prSet.id, { title: prSet.title }, 'Title updated')
                          }
                          className="bg-transparent border-b border-transparent hover:border-white/30 focus:border-gold-400 focus:outline-none text-sm font-bold text-white min-w-[180px]"
                        />
                        <span className="text-[10.5px] text-slate-300 hidden sm:inline">
                          Pre: {counts.preCore}/3 · Post: {counts.postCore}/3
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeletePeerReviewSet(prSet.id)}
                        className="px-2 py-1 rounded-lg bg-white/10 hover:bg-rose-600 text-slate-200 hover:text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                        Delete
                      </button>
                    </div>

                    <div className="p-4 space-y-4">
                      {/* 2-Stage Workflow Status (Group Review FIRST -> GSC Remote Session) */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="space-y-1.5">
                          <label className="text-[11px] font-extrabold uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
                            <span className="w-4 h-4 rounded-full bg-navy-900 text-gold-300 text-[9.5px] flex items-center justify-center">
                              1
                            </span>
                            Peer Review Group Session Status (Required First)
                          </label>
                          <select
                            value={prSet.peerGroupStatus}
                            onChange={(e) =>
                              savePeerSetField(
                                prSet.id,
                                {
                                  peerGroupStatus: e.target.value as PeerGroupReviewStatus,
                                  peerGroupReviewedDate:
                                    e.target.value === 'reviewed_approved'
                                      ? new Date().toISOString().slice(0, 10)
                                      : prSet.peerGroupReviewedDate,
                                },
                                'Updated Peer Group status'
                              )
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-400"
                          >
                            {PEER_GROUP_STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[11px] font-extrabold uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
                            <span className="w-4 h-4 rounded-full bg-purple-700 text-white text-[9.5px] flex items-center justify-center">
                              2
                            </span>
                            GSC Remote Session Status
                            {!groupApproved && (
                              <span className="inline-flex items-center gap-0.5 text-[9.5px] text-amber-700 normal-case font-semibold">
                                <Lock className="w-3 h-3" /> Complete Group Review First
                              </span>
                            )}
                          </label>
                          <select
                            value={prSet.gscRemoteStatus}
                            disabled={!groupApproved}
                            onChange={(e) =>
                              savePeerSetField(
                                prSet.id,
                                { gscRemoteStatus: e.target.value as GscRemoteSessionStatus },
                                'Updated GSC Remote Session status'
                              )
                            }
                            className={`w-full px-3 py-2 rounded-lg border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-400 ${
                              groupApproved
                                ? 'border-slate-300 bg-white text-navy-900'
                                : 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            {GSC_REMOTE_STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* 1 Set of Pre & Post X-Ray Upload Grid */}
                      <div className="space-y-3">
                        {/* PRE SET */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-sky-900 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-sky-500" />
                              Pre-Adjustment X-Rays (1 Set Only)
                            </span>
                            <span className="text-[11px] font-semibold text-slate-500">
                              {counts.preCore}/3 core views uploaded
                            </span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                            {PRE_SLOTS.map((slot) => (
                              <XraySlotCard
                                key={slot.key}
                                slotLabel={slot.label}
                                slotShort={slot.short}
                                required={slot.required}
                                tone="pre"
                                fileRef={prSet.files[slot.key]}
                                uploadingPct={slotProgress[`peer:${prSet.id}:${slot.key}`]}
                                onUploadFile={(f) =>
                                  handleUploadSlot('peer', prSet.id, slot.key, f)
                                }
                                onRemoveFile={() => handleRemoveSlot('peer', prSet.id, slot.key)}
                                onPreview={setPreviewRef}
                              />
                            ))}
                          </div>
                        </div>

                        {/* POST SET */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-emerald-500" />
                              Post-Adjustment X-Rays (1 Set Only)
                            </span>
                            <span className="text-[11px] font-semibold text-slate-500">
                              {counts.postCore}/3 core views uploaded
                            </span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                            {POST_SLOTS.map((slot) => (
                              <XraySlotCard
                                key={slot.key}
                                slotLabel={slot.label}
                                slotShort={slot.short}
                                required={slot.required}
                                tone="post"
                                fileRef={prSet.files[slot.key]}
                                uploadingPct={slotProgress[`peer:${prSet.id}:${slot.key}`]}
                                onUploadFile={(f) =>
                                  handleUploadSlot('peer', prSet.id, slot.key, f)
                                }
                                onRemoveFile={() => handleRemoveSlot('peer', prSet.id, slot.key)}
                                onPreview={setPreviewRef}
                              />
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Comment Section: Short Case History & Questions to the Group */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-navy-900">
                            Short Case History
                          </label>
                          <textarea
                            rows={3}
                            value={prSet.caseHistory}
                            onChange={(e) =>
                              updatePeerSetLocal(prSet.id, { caseHistory: e.target.value })
                            }
                            onBlur={() =>
                              savePeerSetField(
                                prSet.id,
                                { caseHistory: prSet.caseHistory },
                                'Auto-saved case history'
                              )
                            }
                            placeholder="Brief patient history, chief complaint, listing, headpiece placement, adjustment notes..."
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-400"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-navy-900">
                            Questions to the Group
                          </label>
                          <textarea
                            rows={3}
                            value={prSet.questionsToGroup}
                            onChange={(e) =>
                              updatePeerSetLocal(prSet.id, { questionsToGroup: e.target.value })
                            }
                            onBlur={() =>
                              savePeerSetField(
                                prSet.id,
                                { questionsToGroup: prSet.questionsToGroup },
                                'Auto-saved questions'
                              )
                            }
                            placeholder="What would you like your peer team or GSC instructors to check? (e.g., S-line, headpiece height, rotation, contact point...)"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-400"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setNotifyModal({
                                category: 'peer',
                                targetId: prSet.id,
                                setTitle: prSet.title,
                                files: prSet.files,
                                caseHistory: prSet.caseHistory,
                                questionsToGroup: prSet.questionsToGroup,
                              })
                            }
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
                          >
                            <BellRing className="w-3.5 h-3.5" />
                            Send Links to Team &amp; Instructors + Remind in WhatsApp
                          </button>
                          {prSet.lastNotifiedAt && (
                            <span className="text-[10.5px] font-semibold text-emerald-700">
                              ✓ Links sent {new Date(prSet.lastNotifiedAt).toLocaleDateString()}
                            </span>
                          )}
                          {prSet.whatsappRemindedAt && (
                            <span className="text-[10.5px] font-semibold text-emerald-700">
                              ✓ WhatsApp reminded
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            savePeerSetField(
                              prSet.id,
                              {
                                caseHistory: prSet.caseHistory,
                                questionsToGroup: prSet.questionsToGroup,
                              },
                              'Saved case history & questions'
                            )
                          }
                          className="px-3.5 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <Save className="w-3.5 h-3.5 text-gold-300" />
                          Save Case Notes
                        </button>
                      </div>

                      {/* Group Comments Thread */}
                      <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 space-y-2.5">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                          <MessageSquare className="w-3.5 h-3.5 text-navy-700" />
                          Peer Group &amp; Instructor Comments ({(prSet.comments || []).length})
                        </div>

                        {(prSet.comments || []).length > 0 && (
                          <div className="space-y-1.5 max-h-40 overflow-y-auto">
                            {(prSet.comments || []).map((c) => (
                              <div
                                key={c.id}
                                className="rounded-lg bg-white border border-slate-200 px-3 py-2 text-xs"
                              >
                                <div className="flex items-center justify-between gap-2 text-[10.5px] text-slate-500 mb-0.5">
                                  <strong className="text-navy-900">{c.author}</strong>
                                  <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                                </div>
                                <p className="text-slate-700 whitespace-pre-wrap">{c.text}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={commentDrafts[draftKey] || ''}
                            onChange={(e) =>
                              setCommentDrafts((prev) => ({ ...prev, [draftKey]: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddComment('peer', prSet.id);
                              }
                            }}
                            placeholder="Add peer review feedback or answer a question..."
                            className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-300"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddComment('peer', prSet.id)}
                            className="px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold inline-flex items-center gap-1"
                          >
                            <Send className="w-3 h-3" />
                            Post
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* CATEGORY 2: FOR GSC 2027 (One Set of Pre & Post · Due 1/15/2027)   */}
      {/* ================================================================= */}
      {activeTab === 'gsc_2027' && (
        <div className="space-y-5">
          {/* Strict Deadline Banner */}
          <div
            className={`rounded-2xl border-2 p-4 flex flex-wrap items-center justify-between gap-3 ${
              gsc2027SetReady
                ? 'bg-emerald-50/70 border-emerald-300'
                : 'bg-rose-50/70 border-rose-300'
            }`}
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider ${
                    gsc2027SetReady
                      ? 'bg-emerald-600 text-white'
                      : 'bg-rose-600 text-white'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  For GSC 2027 — {gsc2027SetReady ? '1 Set Ready ✓' : '0 / 1 Set Uploaded'}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-rose-200 text-rose-800 text-[10.5px] font-extrabold">
                  <CalendarClock className="w-3 h-3" />
                  Must Be Submitted by Jan 15, 2027 ({daysToGsc2027Deadline}d left)
                </span>
              </div>
              <p className="text-xs sm:text-sm text-navy-950 font-semibold">
                Upload <strong>one complete set of Pre &amp; Post X-rays</strong> for GSC 2027
                along with a short case history and questions for the group before{' '}
                <strong>January 15, 2027</strong>.
              </p>
            </div>
          </div>

          {/* Single Required Pre & Post Set for GSC 2027 */}
          {[gsc2027PrimarySet].map((gSet) => {
            const counts = countPrePost(gSet.files);
            const draftKey = `gsc2027:${gSet.setNumber}`;

            return (
              <div
                key={gSet.setNumber}
                className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
              >
                <div className="bg-navy-950 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2 py-0.5 rounded bg-gold-500 text-navy-950 text-[10.5px] font-extrabold">
                      GSC 2027 SET
                    </span>
                    <span className="text-sm font-bold">GSC 2027 Pre &amp; Post Case Set</span>
                    <span className="text-[11px] text-slate-300">
                      Pre: {counts.preCore}/3 · Post: {counts.postCore}/3
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={async () => {
                      const nextSubmitted = !gSet.submitted;
                      await saveGsc2027Field(
                        gSet.setNumber,
                        {
                          submitted: nextSubmitted,
                          submittedAt: nextSubmitted ? new Date().toISOString() : undefined,
                        },
                        nextSubmitted
                          ? 'Marked GSC 2027 Set Submitted ✓'
                          : 'Re-opened GSC 2027 Set'
                      );
                      if (nextSubmitted) {
                        void dispatchPortalNotification({
                          category: 'gsc2027',
                          setTitle: gSet.title,
                          files: gSet.files,
                          caseHistory: gSet.caseHistory,
                          questionsToGroup: gSet.questionsToGroup,
                        });
                        setNotifyModal({
                          category: 'gsc2027',
                          targetId: gSet.setNumber,
                          setTitle: gSet.title,
                          files: gSet.files,
                          caseHistory: gSet.caseHistory,
                          questionsToGroup: gSet.questionsToGroup,
                        });
                      }
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                      gSet.submitted
                        ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                        : 'bg-gold-500 hover:bg-gold-600 text-navy-950'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {gSet.submitted ? 'Submitted for GSC 2027 ✓' : 'Mark GSC 2027 Set Submitted'}
                  </button>
                </div>

                <div className="p-4 space-y-4">
                  {/* PRE X-RAYS */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-sky-900 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-sky-500" />
                        GSC 2027 — Pre-Adjustment X-Rays
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {counts.preCore}/3 core views
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {PRE_SLOTS.map((slot) => (
                        <XraySlotCard
                          key={slot.key}
                          slotLabel={slot.label}
                          slotShort={slot.short}
                          required={slot.required}
                          tone="pre"
                          fileRef={gSet.files[slot.key]}
                          uploadingPct={slotProgress[`gsc2027:${gSet.setNumber}:${slot.key}`]}
                          onUploadFile={(f) =>
                            handleUploadSlot('gsc2027', gSet.setNumber, slot.key, f)
                          }
                          onRemoveFile={() => handleRemoveSlot('gsc2027', gSet.setNumber, slot.key)}
                          onPreview={setPreviewRef}
                        />
                      ))}
                    </div>
                  </div>

                  {/* POST X-RAYS */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        GSC 2027 — Post-Adjustment X-Rays
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {counts.postCore}/3 core views
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {POST_SLOTS.map((slot) => (
                        <XraySlotCard
                          key={slot.key}
                          slotLabel={slot.label}
                          slotShort={slot.short}
                          required={slot.required}
                          tone="post"
                          fileRef={gSet.files[slot.key]}
                          uploadingPct={slotProgress[`gsc2027:${gSet.setNumber}:${slot.key}`]}
                          onUploadFile={(f) =>
                            handleUploadSlot('gsc2027', gSet.setNumber, slot.key, f)
                          }
                          onRemoveFile={() => handleRemoveSlot('gsc2027', gSet.setNumber, slot.key)}
                          onPreview={setPreviewRef}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Short Case History & Questions to the Group */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-navy-900">
                        Short Case History
                      </label>
                      <textarea
                        rows={3}
                        value={gSet.caseHistory}
                        onChange={(e) =>
                          updateGsc2027Local(gSet.setNumber, { caseHistory: e.target.value })
                        }
                        onBlur={() =>
                          saveGsc2027Field(
                            gSet.setNumber,
                            { caseHistory: gSet.caseHistory },
                            'Auto-saved GSC 2027 case history'
                          )
                        }
                        placeholder="Short patient history, presenting symptoms, listing, headpiece & adjustment notes..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-400"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-navy-900">
                        Questions to the Group
                      </label>
                      <textarea
                        rows={3}
                        value={gSet.questionsToGroup}
                        onChange={(e) =>
                          updateGsc2027Local(gSet.setNumber, { questionsToGroup: e.target.value })
                        }
                        onBlur={() =>
                          saveGsc2027Field(
                            gSet.setNumber,
                            { questionsToGroup: gSet.questionsToGroup },
                            'Auto-saved GSC 2027 questions'
                          )
                        }
                        placeholder="Questions or specific clinical points you want to discuss at GSC 2027..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-400"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setNotifyModal({
                            category: 'gsc2027',
                            targetId: gSet.setNumber,
                            setTitle: gSet.title,
                            files: gSet.files,
                            caseHistory: gSet.caseHistory,
                            questionsToGroup: gSet.questionsToGroup,
                          })
                        }
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
                      >
                        <BellRing className="w-3.5 h-3.5" />
                        Send Links to Team &amp; Instructors + Remind in WhatsApp
                      </button>
                      {gSet.lastNotifiedAt && (
                        <span className="text-[10.5px] font-semibold text-emerald-700">
                          ✓ Links sent {new Date(gSet.lastNotifiedAt).toLocaleDateString()}
                        </span>
                      )}
                      {gSet.whatsappRemindedAt && (
                        <span className="text-[10.5px] font-semibold text-emerald-700">
                          ✓ WhatsApp reminded
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        saveGsc2027Field(
                          gSet.setNumber,
                          {
                            caseHistory: gSet.caseHistory,
                            questionsToGroup: gSet.questionsToGroup,
                          },
                          'Saved GSC 2027 case notes'
                        )
                      }
                      className="px-3.5 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5 text-gold-300" />
                      Save Case Notes
                    </button>
                  </div>

                  {/* Group Comments Thread */}
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 space-y-2.5">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-navy-700" />
                      Group &amp; Instructor Comments ({(gSet.comments || []).length})
                    </div>

                    {(gSet.comments || []).length > 0 && (
                      <div className="space-y-1.5 max-h-40 overflow-y-auto">
                        {(gSet.comments || []).map((c) => (
                          <div
                            key={c.id}
                            className="rounded-lg bg-white border border-slate-200 px-3 py-2 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2 text-[10.5px] text-slate-500 mb-0.5">
                              <strong className="text-navy-900">{c.author}</strong>
                              <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                            </div>
                            <p className="text-slate-700 whitespace-pre-wrap">{c.text}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={commentDrafts[draftKey] || ''}
                        onChange={(e) =>
                          setCommentDrafts((prev) => ({ ...prev, [draftKey]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddComment('gsc2027', gSet.setNumber);
                          }
                        }}
                        placeholder="Add feedback or question on this GSC 2027 set..."
                        className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-300"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddComment('gsc2027', gSet.setNumber)}
                        className="px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold inline-flex items-center gap-1"
                      >
                        <Send className="w-3 h-3" />
                        Post
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Notify Team Members & Instructors/Director + Remind in WhatsApp Mini Group Modal */}
      {notifyModal && (() => {
        const pkg = buildSharePackage(notifyModal);
        const markNotified = async (field: 'lastNotifiedAt' | 'whatsappRemindedAt') => {
          const ts = new Date().toISOString();
          if (notifyModal.category === 'peer') {
            await savePeerSetField(
              String(notifyModal.targetId),
              { [field]: ts },
              field === 'whatsappRemindedAt' ? 'WhatsApp reminder logged ✓' : 'Notification logged ✓'
            );
          } else {
            await saveGsc2027Field(
              notifyModal.targetId as 1 | 2,
              { [field]: ts },
              field === 'whatsappRemindedAt' ? 'WhatsApp reminder logged ✓' : 'Notification logged ✓'
            );
          }
        };

        return (
          <div
            onClick={() => setNotifyModal(null)}
            className="fixed inset-0 z-50 bg-navy-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-w-2xl w-full bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              {/* Modal Header */}
              <div className="bg-navy-950 text-white px-5 py-4 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center shrink-0">
                    <BellRing className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-gold-300">
                      Portal Alert Sent Automatically ✓ · {pkg.catLabel}
                    </p>
                    <h3 className="text-base font-bold leading-snug mt-0.5">
                      {notifyModal.lastUploadedFileName
                        ? `Uploaded: ${notifyModal.lastUploadedFileName}`
                        : `Share ${notifyModal.setTitle} Links`}
                    </h3>
                    <p className="text-xs text-navy-200 mt-0.5">
                      Send the direct link to your uploaded files to all team members &amp; GSC
                      instructors/director, and remind your team in your WhatsApp mini group.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setNotifyModal(null)}
                  className="p-1.5 rounded-lg hover:bg-white/15 text-slate-300 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-5 overflow-y-auto space-y-4">
                {/* Recipients List */}
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-navy-900">
                      Recipients ({notificationRecipients.allRecipients.length})
                    </span>
                    <span className="text-[10.5px] font-semibold text-emerald-700">
                      In-portal bell notification already delivered ✓
                    </span>
                  </div>

                  {notificationRecipients.teammates.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        {peerTeams[0]?.name || 'Peer Review Team'} Members
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {notificationRecipients.teammates.map((m) => (
                          <span
                            key={m.id}
                            className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] font-semibold text-navy-900"
                          >
                            {formatMemberName(m)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase text-gold-700">
                      GSC Director &amp; Instructors
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {notificationRecipients.faculty.map((f) => (
                        <span
                          key={f.id}
                          className="px-2 py-0.5 rounded-full bg-gold-50 border border-gold-200 text-[11px] font-semibold text-navy-900"
                        >
                          ★ {formatMemberName(f)}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Step 1: Send Link via Email / Gmail */}
                <div className="rounded-xl border border-navy-200 bg-navy-50/40 p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-navy-900 text-gold-300 text-[11px] font-extrabold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <h4 className="text-xs font-extrabold text-navy-950">
                      Send Uploaded File Links to All Team Members &amp; Instructors/Director
                    </h4>
                  </div>

                  <p className="text-[11.5px] text-slate-600">
                    Includes the direct case review link and direct links to all{' '}
                    <strong>{pkg.uploadedFiles.length}</strong> uploaded X-ray file
                    {pkg.uploadedFiles.length !== 1 ? 's' : ''}.
                  </p>

                  <div className="flex flex-wrap gap-2">
                    <a
                      href={pkg.gmailUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => void markNotified('lastNotifiedAt')}
                      className="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5 text-gold-300" />
                      Send via Gmail ({notificationRecipients.recipientEmails.length})
                      <ExternalLink className="w-3 h-3 opacity-80" />
                    </a>

                    <a
                      href={pkg.mailtoUrl}
                      onClick={() => void markNotified('lastNotifiedAt')}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-navy-900 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Send className="w-3.5 h-3.5 text-navy-700" />
                      Open Default Mail App
                    </a>

                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(pkg.emailBody);
                          setCopiedEmailBody(true);
                          setTimeout(() => setCopiedEmailBody(false), 2000);
                        } catch {
                          // ignore
                        }
                      }}
                      className="px-3 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      {copiedEmailBody ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedEmailBody ? 'Copied!' : 'Copy Links'}
                    </button>
                  </div>
                </div>

                {/* Step 2: Remind Team in WhatsApp Mini Group */}
                <div className="rounded-xl border-2 border-emerald-300 bg-emerald-50/70 p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <h4 className="text-xs font-extrabold text-emerald-950">
                      Please Remind Your Team in Your WhatsApp Mini Group!
                    </h4>
                  </div>

                  <p className="text-[11.5px] text-emerald-900">
                    Click below to copy the ready-to-send reminder message (with your direct X-ray
                    link) and open <strong>{peerTeams[0]?.name || 'your WhatsApp Mini Group'}</strong>{' '}
                    so your teammates know your X-rays are ready for review.
                  </p>

                  <pre className="text-[11px] bg-white border border-emerald-200 rounded-lg p-2.5 text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
                    {pkg.whatsappMsg}
                  </pre>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(pkg.whatsappMsg);
                          setCopiedWhatsapp(true);
                          setTimeout(() => setCopiedWhatsapp(false), 2500);
                        } catch {
                          // ignore
                        }
                        void markNotified('whatsappRemindedAt');
                        window.open(activeWhatsappUrl, '_blank', 'noopener,noreferrer');
                      }}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      {copiedWhatsapp
                        ? 'Message Copied — Opening WhatsApp!'
                        : `Copy Reminder & Open ${peerTeams[0]?.name || 'Team'} WhatsApp Mini Group`}
                      <ExternalLink className="w-3 h-3 opacity-85" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500">
                  Uploading more views? You can close this now and send once all Pre &amp; Post views
                  are uploaded.
                </span>
                <button
                  type="button"
                  onClick={() => setNotifyModal(null)}
                  className="px-4 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-navy-900 text-xs font-bold shrink-0"
                >
                  Continue Uploading
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Lightbox Image Preview Modal */}
      {previewRef && (
        <div
          onClick={() => setPreviewRef(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl w-full bg-navy-950 rounded-2xl border border-white/15 overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-2.5 flex items-center justify-between border-b border-white/10 text-white">
              <div className="text-xs font-bold truncate">{previewRef.fileName}</div>
              <div className="flex items-center gap-2">
                <a
                  href={`${previewRef.url}?download=1`}
                  download={previewRef.fileName}
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewRef(null)}
                  className="p-1 rounded-lg hover:bg-white/15"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-3 bg-black flex items-center justify-center max-h-[80vh]">
              <img
                src={previewRef.url}
                alt={previewRef.fileName}
                className="max-h-[75vh] max-w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
