import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  Coffee,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  FolderOpen,
  KeyRound,
  Lock,
  Receipt,
  Search,
  Share2,
  ShieldCheck,
  Shirt,
  Trash2,
  Upload,
  Users,
  Utensils,
  Wrench,
} from 'lucide-react';
import {
  DoctorMediaItem,
  DoctorOverride,
  DoctorProfile,
  OverridesRecord,
  PortalUser,
  ReimbursementStatus,
} from '../types';
import {
  REIMBURSEMENT_CATEGORIES,
  SOCIAL_PLATFORMS,
  XRAY_PRACTICAL_SLOTS,
  computeReimbursementTotals,
  exportDoctorsToCsv,
  formatMemberName,
  formatSocialUrl,
  getCompletionReport,
  getTierMeta,
  getXraySlotLabel,
} from '../utils/doctorHelpers';
import { getLeaderPeerTeams, isPeerTeamLeader, PEER_REVIEW_TEAMS } from '../data/peerReviewTeams';
import {
  deleteDoctorMediaFile,
  fetchDoctorMedia,
  formatFileSize,
} from '../utils/mediaApi';
import { SocialIcon } from './SocialIcons';
import { AccessControlPanel } from './AccessControlPanel';

interface AdminDashboardProps {
  doctors: DoctorProfile[];
  overrides: OverridesRecord;
  authUser: PortalUser;
  googleClientId: string;
  onRefreshAuth: () => Promise<void>;
  onEditDoctor: (doctor: DoctorProfile) => void;
  onSaveDoctor: (id: string, patch: DoctorOverride) => Promise<void>;
  onImportOverrides: (next: OverridesRecord) => Promise<void>;
}

type AdminTab =
  | 'access'
  | 'roster'
  | 'practical'
  | 'reimbursements'
  | 'russamano'
  | 'equipment'
  | 'hospitality'
  | 'social'
  | 'media';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  doctors,
  overrides,
  authUser,
  googleClientId,
  onRefreshAuth,
  onEditDoctor,
  onSaveDoctor,
  onImportOverrides,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('access');
  const [maxPerSlot, setMaxPerSlot] = useState<number>(4);
  const [assigningFcfs, setAssigningFcfs] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'incomplete' | 'complete'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedSchedule, setCopiedSchedule] = useState(false);
  const [allMedia, setAllMedia] = useState<DoctorMediaItem[]>([]);
  const [mediaLoaded, setMediaLoaded] = useState(false);

  const loadAllMedia = async () => {
    const items = await fetchDoctorMedia();
    setAllMedia(items);
    setMediaLoaded(true);
  };

  const stats = useMemo(() => {
    const reports = doctors.map((d) => ({ doc: d, rep: getCompletionReport(d) }));
    const completedCount = reports.filter((r) => r.rep.isComplete).length;
    const avgPct = Math.round(
      reports.reduce((acc, r) => acc + r.rep.percentage, 0) / Math.max(1, doctors.length)
    );

    const feb2Docs = doctors.filter(
      (d) =>
        d.eventPreferences.russamanoService === 'Feb 2nd' ||
        d.eventPreferences.russamanoService === 'Both Feb 2nd & 3rd'
    );
    const feb3Docs = doctors.filter(
      (d) =>
        d.eventPreferences.russamanoService === 'Feb 3rd' ||
        d.eventPreferences.russamanoService === 'Both Feb 2nd & 3rd'
    );
    const russamanoNotNeeded = doctors.filter(
      (d) => d.eventPreferences.russamanoService === 'Not Needed'
    );
    const russamanoPending = doctors.filter((d) => !d.eventPreferences.russamanoService);

    const vertexOrders = doctors.filter((d) => d.eventPreferences.wantVertexSquare === 'Yes');
    const vertexTotalQty = vertexOrders.reduce(
      (sum, d) => sum + (d.eventPreferences.vertexSquareQty || 1),
      0
    );

    const caliperOrders = doctors.filter((d) => d.eventPreferences.wantStansHipCalipers === 'Yes');
    const caliperTotalQty = caliperOrders.reduce(
      (sum, d) => sum + (d.eventPreferences.stansHipCalipersQty || 1),
      0
    );

    const coordHaveCount = doctors.filter((d) => d.eventPreferences.hasGscCoordinator === 'Yes').length;
    const coordExtraOrders = doctors.filter((d) => d.eventPreferences.buyExtraCoordinator === 'Yes');
    const coordExtraQty = coordExtraOrders.reduce(
      (sum, d) => sum + (d.eventPreferences.extraCoordinatorQty || 1),
      0
    );

    const tshirtOrders = doctors.filter(
      (d) => d.eventPreferences.extraTShirtSize && d.eventPreferences.extraTShirtSize !== 'None'
    );
    const tshirtBySize: Record<string, number> = {};
    let tshirtTotalQty = 0;
    tshirtOrders.forEach((d) => {
      const sz = d.eventPreferences.extraTShirtSize;
      const qty = d.eventPreferences.extraTShirtQty || 1;
      tshirtBySize[sz] = (tshirtBySize[sz] || 0) + qty;
      tshirtTotalQty += qty;
    });

    const thuDinnerDocs = doctors.filter((d) => d.eventPreferences.thursdayDinnerRsvp === 'Yes');
    const thuDinnerGuests = thuDinnerDocs.reduce(
      (sum, d) => sum + (d.eventPreferences.thursdayAdditionalGuests || 0),
      0
    );
    const friDinnerDocs = doctors.filter((d) => d.eventPreferences.fridayDinnerRsvp === 'Yes');
    const friDinnerGuests = friDinnerDocs.reduce(
      (sum, d) => sum + (d.eventPreferences.fridayAdditionalGuests || 0),
      0
    );

    return {
      completedCount,
      avgPct,
      feb2Docs,
      feb3Docs,
      russamanoNotNeeded,
      russamanoPending,
      vertexOrders,
      vertexTotalQty,
      caliperOrders,
      caliperTotalQty,
      coordHaveCount,
      coordExtraOrders,
      coordExtraQty,
      tshirtOrders,
      tshirtBySize,
      tshirtTotalQty,
      thuDinnerDocs,
      thuDinnerGuests,
      friDinnerDocs,
      friDinnerGuests,
    };
  }, [doctors]);

  const filteredRoster = useMemo(() => {
    const q = search.trim().toLowerCase();
    return doctors.filter((d) => {
      const rep = getCompletionReport(d);
      if (statusFilter === 'complete' && !rep.isComplete) return false;
      if (statusFilter === 'incomplete' && rep.isComplete) return false;
      if (!q) return true;
      return (
        `${d.firstName} ${d.lastName}`.toLowerCase().includes(q) ||
        d.clinicName.toLowerCase().includes(q) ||
        d.stateRegion.toLowerCase().includes(q) ||
        d.country.toLowerCase().includes(q) ||
        d.candidacyLevel.toLowerCase().includes(q)
      );
    });
  }, [doctors, search, statusFilter]);

  const handleCopyEditLink = async (id: string) => {
    const url = `${window.location.origin}${window.location.pathname}#/edit/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleExportCsv = () => {
    const csv = exportDoctorsToCsv(doctors);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gsc-2027-portal-export-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(overrides, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gsc-2027-overrides-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}')) as OverridesRecord;
        if (parsed && typeof parsed === 'object') {
          await onImportOverrides(parsed);
        }
      } catch {
        // invalid json
      }
    };
    reader.readAsText(file);
  };

  const handleCopyRussamanoSchedule = async () => {
    const lines = [
      '=== Dr. Michael Russamano Professional Service Schedule (GSC 2027) ===',
      '',
      `TUESDAY, FEB 2ND (${stats.feb2Docs.length} reserved):`,
      ...stats.feb2Docs.map(
        (d) =>
          `- Dr. ${d.firstName} ${d.lastName} (${d.cellPhone || d.email})${
            d.eventPreferences.russamanoNotes ? ` — ${d.eventPreferences.russamanoNotes}` : ''
          }`
      ),
      '',
      `WEDNESDAY, FEB 3RD (${stats.feb3Docs.length} reserved):`,
      ...stats.feb3Docs.map(
        (d) =>
          `- Dr. ${d.firstName} ${d.lastName} (${d.cellPhone || d.email})${
            d.eventPreferences.russamanoNotes ? ` — ${d.eventPreferences.russamanoNotes}` : ''
          }`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSchedule(true);
      setTimeout(() => setCopiedSchedule(false), 2000);
    } catch {
      // ignore
    }
  };

  if (!authUser.isAdmin) {
    return (
      <div className="max-w-md mx-auto my-12 bg-white rounded-3xl border border-rose-200 shadow-card p-8 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-bold text-navy-900">Admin Access Restricted</h1>
        <p className="text-xs text-slate-600 leading-relaxed">
          The GSC 2027 Admin Console is restricted exclusively to{' '}
          <strong>Lisa Dickholtz (Chair of the GSC)</strong> and{' '}
          <strong>Dr. Daiki Ishiyama (GSC Director)</strong>.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16">
      {/* Admin Header & Export Controls */}
      <div className="bg-navy-950 text-white rounded-2xl p-6 shadow-card flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gold-500/20 border border-gold-400/40 text-gold-300 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">GSC 2027 Admin &amp; Access Hub</h1>
            <p className="text-xs text-navy-200 mt-0.5">
              Signed in as Admin: <strong>{authUser.name}</strong> ({authUser.email}) · {doctors.length} GSC members
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="px-3.5 py-2 rounded-xl bg-gold-500 hover:bg-gold-400 text-navy-950 text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            Export Master CSV
          </button>
          <button
            onClick={handleExportJson}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 border border-white/15"
          >
            <Download className="w-3.5 h-3.5" />
            Backup JSON
          </button>
          <label className="cursor-pointer px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 border border-white/15">
            <Upload className="w-3.5 h-3.5" />
            Import JSON
            <input type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
          </label>
        </div>
      </div>

      {/* Executive KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Profiles Complete
          </p>
          <p className="text-2xl font-extrabold text-navy-900 mt-1">
            {stats.completedCount}
            <span className="text-sm font-semibold text-slate-400"> / {doctors.length}</span>
          </p>
          <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
            Avg completion: {stats.avgPct}%
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-navy-200 p-4 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-navy-700">
            Dinner RSVP (Thu/Fri)
          </p>
          <p className="text-2xl font-extrabold text-navy-900 mt-1">
            {stats.thuDinnerDocs.length + stats.thuDinnerGuests}{' '}
            <span className="text-xs font-semibold text-slate-400">Thu</span>
            {' · '}
            {stats.friDinnerDocs.length + stats.friDinnerGuests}{' '}
            <span className="text-xs font-semibold text-slate-400">Fri</span>
          </p>
          <p className="text-[11px] text-amber-700 font-medium mt-0.5">
            +{stats.thuDinnerGuests} / +{stats.friDinnerGuests} paid guests
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-gold-200 p-4 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gold-700">
            Dr. Russamano (Feb 2/3)
          </p>
          <p className="text-2xl font-extrabold text-navy-900 mt-1">
            {stats.feb2Docs.length} <span className="text-xs font-semibold text-slate-400">Feb 2</span>
            {' · '}
            {stats.feb3Docs.length} <span className="text-xs font-semibold text-slate-400">Feb 3</span>
          </p>
          <p className="text-[11px] text-amber-700 font-medium mt-0.5">
            {stats.russamanoPending.length} pending responses
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Extra GSC T-Shirts
          </p>
          <p className="text-2xl font-extrabold text-navy-900 mt-1">{stats.tshirtTotalQty}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {stats.tshirtOrders.length} doctor(s) ordered
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Vertex Square
          </p>
          <p className="text-2xl font-extrabold text-navy-900 mt-1">{stats.vertexTotalQty}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {stats.vertexOrders.length} doctor(s) requested
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Stan&apos;s Hip Calipers
          </p>
          <p className="text-2xl font-extrabold text-navy-900 mt-1">{stats.caliperTotalQty}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Extra Coordinators: {stats.coordExtraQty}
          </p>
        </div>
      </div>

      {/* Admin Sub-Navigation Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200/80 shadow-sm">
        {(
          [
            { id: 'access', label: 'Google Access Control', icon: KeyRound },
            { id: 'roster', label: 'Roster & Edit Links', icon: Users },
            { id: 'practical', label: 'X-Ray Slots & Group Leaders', icon: CalendarClock },
            { id: 'reimbursements', label: 'Instructor Reimbursements', icon: Receipt },
            { id: 'russamano', label: 'Dr. Russamano (Feb 2 & 3)', icon: CalendarClock },
            { id: 'equipment', label: 'Tools, Coordinator & Shirts', icon: Wrench },
            { id: 'hospitality', label: 'Dinner RSVP, Drinks & Dietary', icon: Coffee },
            { id: 'social', label: 'Social Tagging Matrix', icon: Share2 },
            { id: 'media', label: 'Photos & Videos Folder', icon: FolderOpen },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                if (tab.id === 'media' && !mediaLoaded) {
                  loadAllMedia();
                }
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all ${
                active
                  ? 'bg-navy-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 0: GOOGLE ACCESS CONTROL (Lisa Dickholtz & Dr. Daiki ONLY) */}
      {activeTab === 'access' && (
        <AccessControlPanel
          doctors={doctors}
          currentGoogleClientId={googleClientId}
          onGoogleClientIdUpdated={onRefreshAuth}
        />
      )}

      {/* TAB 1: ROSTER & PERSONAL EDIT LINKS */}
      {activeTab === 'roster' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search doctor, clinic, state, country..."
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-navy-500"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {(['all', 'incomplete', 'complete'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setStatusFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                    statusFilter === f
                      ? 'bg-navy-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {f === 'incomplete' ? 'Needs Info' : f}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10.5px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Doctor &amp; Role</th>
                  <th className="py-3 px-4">Clinic &amp; Location</th>
                  <th className="py-3 px-4">No-Recording Consent</th>
                  <th className="py-3 px-4">Completion</th>
                  <th className="py-3 px-4">Missing Info</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRoster.map((doc, idx) => {
                  const rep = getCompletionReport(doc);
                  const tier = getTierMeta(doc);
                  const isLeader = !doc.isInstructor && isPeerTeamLeader(doc.id);
                  const leaderTeam = isLeader ? getLeaderPeerTeams(doc.id)[0] : null;
                  const consentSigned = Boolean(
                    doc.noRecordingConsent?.agreed && doc.noRecordingConsent?.signedName?.trim()
                  );
                  return (
                    <tr key={doc.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 text-slate-400 font-semibold">{idx + 1}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-navy-900">
                          {formatMemberName(doc)}
                        </div>
                        <div className="flex flex-wrap items-center gap-1 mt-1">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${tier.badgeBg} ${tier.badgeText} ${tier.badgeBorder}`}
                          >
                            {tier.label}
                          </span>
                          {isLeader && (
                            <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-600 text-white whitespace-nowrap">
                              ★ Team Leader{leaderTeam ? ` · G${leaderTeam.teamNumber}` : ''}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-navy-800">
                          {doc.clinicName || <span className="text-amber-700 italic">Missing clinic</span>}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {[doc.city, doc.stateRegion, doc.country].filter(Boolean).join(', ')}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {consentSigned ? (
                          <div>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                              <ShieldCheck className="w-3 h-3" />
                              Signed ✓
                            </span>
                            {doc.noRecordingConsent?.signedDate && (
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                {doc.noRecordingConsent.signedDate}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 w-36">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                rep.isComplete ? 'bg-emerald-500' : 'bg-gold-500'
                              }`}
                              style={{ width: `${rep.percentage}%` }}
                            />
                          </div>
                          <span className="font-bold text-navy-900 w-9 text-right">
                            {rep.percentage}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        {rep.isComplete ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {rep.missingFields.slice(0, 4).map((m) => (
                              <span
                                key={m}
                                className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200/70 text-[10px] font-medium"
                              >
                                {m}
                              </span>
                            ))}
                            {rep.missingFields.length > 4 && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                                +{rep.missingFields.length - 4}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => handleCopyEditLink(doc.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-navy-800 font-semibold inline-flex items-center gap-1"
                            title="Copy doctor's personal edit link"
                          >
                            {copiedId === doc.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            {copiedId === doc.id ? 'Copied' : 'Copy Link'}
                          </button>
                          <button
                            onClick={() => onEditDoctor(doc)}
                            className="px-2.5 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-semibold inline-flex items-center gap-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: DR. MICHAEL RUSSAMANO SERVICE SCHEDULE */}
      {activeTab === 'russamano' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-amber-950">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold">
                  Dr. Michael Russamano Professional Service — Feb 2nd &amp; Feb 3rd
                </p>
                <p className="text-xs text-amber-800">
                  Tuesday Feb 2 starting 10:00 AM &amp; Wednesday Feb 3 · Fee: $100 Checkup/Adjustment
                  · $300 New X-Rays &amp; Adjustment · Reservation required in advance.
                </p>
              </div>
            </div>
            <button
              onClick={handleCopyRussamanoSchedule}
              className="px-3.5 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              {copiedSchedule ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedSchedule ? 'Schedule Copied!' : 'Copy Schedule Text'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Feb 2nd Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-navy-900">
                  Tuesday, Feb 2nd Reservations (Starting 10:00 AM)
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-gold-100 text-gold-800 text-xs font-bold">
                  {stats.feb2Docs.length} Reserved
                </span>
              </div>
              {stats.feb2Docs.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-4 text-center">
                  No reservations for Feb 2nd yet.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 text-xs">
                  {stats.feb2Docs.map((d) => (
                    <li key={d.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-navy-900">
                          Dr. {d.firstName} {d.lastName}
                          {d.eventPreferences.russamanoServiceType && (
                            <span className="ml-1.5 px-2 py-0.5 rounded bg-gold-100 text-gold-900 text-[10px] font-extrabold">
                              {d.eventPreferences.russamanoServiceType}
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {d.eventPreferences.russamanoNotes || d.cellPhone || d.email}
                        </p>
                      </div>
                      <button
                        onClick={() => onEditDoctor(d)}
                        className="text-navy-700 hover:underline font-semibold"
                      >
                        Edit
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Feb 3rd Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-navy-900">Wednesday, Feb 3rd Reservations</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-gold-100 text-gold-800 text-xs font-bold">
                  {stats.feb3Docs.length} Reserved
                </span>
              </div>
              {stats.feb3Docs.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-4 text-center">
                  No reservations for Feb 3rd yet.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 text-xs">
                  {stats.feb3Docs.map((d) => (
                    <li key={d.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-navy-900">
                          Dr. {d.firstName} {d.lastName}
                          {d.eventPreferences.russamanoServiceType && (
                            <span className="ml-1.5 px-2 py-0.5 rounded bg-gold-100 text-gold-900 text-[10px] font-extrabold">
                              {d.eventPreferences.russamanoServiceType}
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {d.eventPreferences.russamanoNotes || d.cellPhone || d.email}
                        </p>
                      </div>
                      <button
                        onClick={() => onEditDoctor(d)}
                        className="text-navy-700 hover:underline font-semibold"
                      >
                        Edit
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 text-xs">
            <p className="font-bold text-navy-900 mb-2">
              Awaiting Response ({stats.russamanoPending.length} doctors) · Declined / Not Needed (
              {stats.russamanoNotNeeded.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {stats.russamanoPending.map((d) => (
                <button
                  key={d.id}
                  onClick={() => onEditDoctor(d)}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-navy-100 text-navy-800 font-medium"
                >
                  Dr. {d.firstName} {d.lastName}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: EQUIPMENT, COORDINATOR & EXTRA T-SHIRTS */}
      {activeTab === 'equipment' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Extra GSC T-Shirts */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2">
                <Shirt className="w-4 h-4 text-navy-600" />
                Extra GSC T-Shirt Orders
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-navy-100 text-navy-800 text-xs font-bold">
                {stats.tshirtTotalQty} Total
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'].map((sz) => (
                <div
                  key={sz}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-center min-w-[54px]"
                >
                  <div className="font-bold text-navy-900">{sz}</div>
                  <div className="text-slate-500 font-semibold">{stats.tshirtBySize[sz] || 0}</div>
                </div>
              ))}
            </div>
            {stats.tshirtOrders.length > 0 ? (
              <ul className="divide-y divide-slate-100 text-xs">
                {stats.tshirtOrders.map((d) => (
                  <li key={d.id} className="py-2 flex justify-between">
                    <span className="font-semibold text-navy-900">
                      Dr. {d.firstName} {d.lastName}
                    </span>
                    <span className="font-bold text-navy-700">
                      Size {d.eventPreferences.extraTShirtSize} ×{' '}
                      {d.eventPreferences.extraTShirtQty || 1}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-400 italic">No extra T-shirt orders recorded yet.</p>
            )}
          </div>

          {/* GSC Coordinator */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-navy-900">GSC Coordinator Status &amp; Extra Orders</h3>
              <span className="px-2.5 py-0.5 rounded-full bg-gold-100 text-gold-800 text-xs font-bold">
                {stats.coordExtraQty} Extra Wanted
              </span>
            </div>
            <p className="text-xs text-slate-600">
              Already have a GSC Coordinator: <strong>{stats.coordHaveCount}</strong> doctor(s)
            </p>
            {stats.coordExtraOrders.length > 0 ? (
              <ul className="divide-y divide-slate-100 text-xs">
                {stats.coordExtraOrders.map((d) => (
                  <li key={d.id} className="py-2 flex justify-between">
                    <span className="font-semibold text-navy-900">
                      Dr. {d.firstName} {d.lastName}
                    </span>
                    <span className="font-bold text-gold-700">
                      Qty {d.eventPreferences.extraCoordinatorQty || 1}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-400 italic">No extra GSC Coordinator requests yet.</p>
            )}
          </div>

          {/* Vertex Square */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-navy-900">Vertex Square Orders</h3>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                {stats.vertexTotalQty} Ordered
              </span>
            </div>
            {stats.vertexOrders.length > 0 ? (
              <ul className="divide-y divide-slate-100 text-xs">
                {stats.vertexOrders.map((d) => (
                  <li key={d.id} className="py-2 flex justify-between">
                    <span className="font-semibold text-navy-900">
                      Dr. {d.firstName} {d.lastName}
                    </span>
                    <span className="font-bold text-emerald-700">
                      Qty {d.eventPreferences.vertexSquareQty || 1}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-400 italic">No Vertex Square orders yet.</p>
            )}
          </div>

          {/* Stan's Hip Calipers */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-navy-900">Stan&apos;s Hip Calipers Orders</h3>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                {stats.caliperTotalQty} Ordered
              </span>
            </div>
            {stats.caliperOrders.length > 0 ? (
              <ul className="divide-y divide-slate-100 text-xs">
                {stats.caliperOrders.map((d) => (
                  <li key={d.id} className="py-2 flex justify-between">
                    <span className="font-semibold text-navy-900">
                      Dr. {d.firstName} {d.lastName}
                    </span>
                    <span className="font-bold text-emerald-700">
                      Qty {d.eventPreferences.stansHipCalipersQty || 1}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-400 italic">No Stan&apos;s Hip Calipers orders yet.</p>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: HOSPITALITY (DINNER RSVP, PREFERRED DRINKS & DIETARY RESTRICTIONS) */}
      {activeTab === 'hospitality' && (
        <div className="space-y-4">
          {/* Dinner Headcount Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-navy-200 shadow-card p-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-navy-600">
                  Thursday Night Dinner Headcount
                </p>
                <p className="text-3xl font-extrabold text-navy-950 mt-1">
                  {stats.thuDinnerDocs.length + stats.thuDinnerGuests}{' '}
                  <span className="text-sm font-semibold text-slate-400">Total Plates</span>
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  <strong>{stats.thuDinnerDocs.length}</strong> doctor(s) +{' '}
                  <strong className="text-amber-700">{stats.thuDinnerGuests}</strong> additional
                  guest(s) (extra charge)
                </p>
              </div>
              <Utensils className="w-8 h-8 text-gold-500 shrink-0" />
            </div>

            <div className="bg-white rounded-2xl border border-navy-200 shadow-card p-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-navy-600">
                  Friday Night Dinner Headcount
                </p>
                <p className="text-3xl font-extrabold text-navy-950 mt-1">
                  {stats.friDinnerDocs.length + stats.friDinnerGuests}{' '}
                  <span className="text-sm font-semibold text-slate-400">Total Plates</span>
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  <strong>{stats.friDinnerDocs.length}</strong> doctor(s) +{' '}
                  <strong className="text-amber-700">{stats.friDinnerGuests}</strong> additional
                  guest(s) (extra charge)
                </p>
              </div>
              <Utensils className="w-8 h-8 text-gold-500 shrink-0" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center gap-2">
              <Utensils className="w-4 h-4 text-navy-600" />
              <h3 className="text-sm font-bold text-navy-900">
                Catering &amp; Dinner RSVP Sheet (Thursday &amp; Friday Night + Extra Guests)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10.5px]">
                  <tr>
                    <th className="py-3 px-4">Doctor</th>
                    <th className="py-3 px-4">Hotel Room &amp; Roommate</th>
                    <th className="py-3 px-4">Thu Night Dinner</th>
                    <th className="py-3 px-4">Fri Night Dinner</th>
                    <th className="py-3 px-4">Preferred Drinks</th>
                    <th className="py-3 px-4">Dietary &amp; Guest Notes</th>
                    <th className="py-3 px-4 text-right">Edit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {doctors.map((d) => {
                    const ep = d.eventPreferences;
                    return (
                      <tr key={d.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-bold text-navy-900 whitespace-nowrap">
                          {formatMemberName(d)}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <div className="flex flex-col gap-1">
                            {d.isInstructor ? (
                              <>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-[10.5px] w-fit bg-emerald-100 text-emerald-900 border border-emerald-300">
                                  Booked by GSC (Tue–Sun)
                                </span>
                                {ep.roommateNotes && (
                                  <span className="text-[10.5px] text-slate-600 max-w-[200px] truncate" title={ep.roommateNotes}>
                                    {ep.roommateNotes}
                                  </span>
                                )}
                              </>
                            ) : ep.stayingAtHotel === 'No' ? (
                              <>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold text-[10.5px] w-fit bg-amber-50 text-amber-900 border border-amber-300">
                                  Not at Hampton Inn
                                </span>
                                <span className="text-[10.5px] font-semibold text-navy-900 max-w-[200px] truncate" title={ep.alternateLodging || ''}>
                                  {ep.alternateLodging || 'Location pending'}
                                </span>
                              </>
                            ) : (
                              <>
                                {ep.roomBooked ? (
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold text-[10.5px] w-fit ${
                                      ep.roomBooked === 'Yes'
                                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                                    }`}
                                  >
                                    Room: {ep.roomBooked === 'Yes' ? 'Booked ✓' : 'Not Yet'}
                                  </span>
                                ) : (
                                  <span className="text-amber-700 italic text-[11px]">Room pending</span>
                                )}
                                {ep.roommateStatus === 'Matched' && ep.roommateDoctorId ? (
                                  <span className="text-[10.5px] font-semibold text-navy-800">
                                    ⇄{' '}
                                    {(() => {
                                      const mate = doctors.find((x) => x.id === ep.roommateDoctorId);
                                      return mate ? formatMemberName(mate) : ep.roommateDoctorId;
                                    })()}
                                  </span>
                                ) : ep.roommateStatus === 'Looking' ? (
                                  <span className="text-[10.5px] font-semibold text-violet-700">
                                    Looking for roommate
                                  </span>
                                ) : ep.roommateStatus === 'Solo' ? (
                                  <span className="text-[10.5px] text-slate-500">By Myself (Solo)</span>
                                ) : null}
                              </>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <div className="flex flex-col gap-1">
                            {ep.thursdayDinnerRsvp ? (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold text-[11px] w-fit ${
                                  ep.thursdayDinnerRsvp === 'Yes'
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : 'bg-slate-100 text-slate-500'
                                }`}
                              >
                                {ep.thursdayDinnerRsvp}
                                {ep.thursdayDinnerRsvp === 'Yes' && ep.thursdayAdditionalGuests > 0
                                  ? ` +${ep.thursdayAdditionalGuests} guest${ep.thursdayAdditionalGuests > 1 ? 's' : ''}`
                                  : ''}
                              </span>
                            ) : (
                              <span className="text-amber-700 italic">Pending</span>
                            )}
                            {ep.wednesdayDinnerRsvp && (
                              <span className="text-[10px] text-slate-500">
                                Wed (opt): <strong>{ep.wednesdayDinnerRsvp}</strong>
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <div className="flex flex-col gap-1">
                            {ep.fridayDinnerRsvp ? (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold text-[11px] w-fit ${
                                  ep.fridayDinnerRsvp === 'Yes'
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : 'bg-slate-100 text-slate-500'
                                }`}
                              >
                                {ep.fridayDinnerRsvp}
                                {ep.fridayDinnerRsvp === 'Yes' && ep.fridayAdditionalGuests > 0
                                  ? ` +${ep.fridayAdditionalGuests} guest${ep.fridayAdditionalGuests > 1 ? 's' : ''}`
                                  : ''}
                              </span>
                            ) : (
                              <span className="text-amber-700 italic">Pending</span>
                            )}
                            {ep.saturdayDinnerRsvp && (
                              <span className="text-[10px] text-slate-500">
                                Sat (opt): <strong>{ep.saturdayDinnerRsvp}</strong>
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-slate-700">
                          {ep.preferredDrinks || (
                            <span className="text-amber-700 italic">Pending</span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700">
                          <div>
                            {ep.dietaryRestrictions || (
                              <span className="text-amber-700 italic">Pending</span>
                            )}
                          </div>
                          {ep.dinnerGuestNotes && (
                            <div className="text-[11px] text-amber-800 mt-0.5">
                              Guests: {ep.dinnerGuestNotes}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            onClick={() => onEditDoctor(d)}
                            className="text-navy-700 hover:underline font-semibold"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: SOCIAL MEDIA TAGGING MATRIX */}
      {activeTab === 'social' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-navy-900">
              Social Media Tagging Matrix (Active Handles vs N/A Opt-Out)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10.5px]">
                <tr>
                  <th className="py-3 px-4">Doctor</th>
                  {SOCIAL_PLATFORMS.map((p) => (
                    <th key={p.key} className="py-3 px-3">
                      <span className="inline-flex items-center gap-1">
                        <SocialIcon platform={p.key} className="w-3.5 h-3.5" />
                        {p.label.split(' ')[0]}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {doctors.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-bold text-navy-900 whitespace-nowrap">
                      Dr. {d.firstName} {d.lastName}
                    </td>
                    {SOCIAL_PLATFORMS.map((p) => {
                      const entry = d.socialMedia[p.key];
                      return (
                        <td key={p.key} className="py-2.5 px-3 max-w-[140px]">
                          {entry.optOut ? (
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-400 font-medium text-[10.5px]">
                              N/A
                            </span>
                          ) : entry.value ? (
                            <a
                              href={formatSocialUrl(p.key, entry.value)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-navy-700 hover:underline truncate block font-medium"
                              title={entry.value}
                            >
                              {entry.value.replace(/^https?:\/\/(www\.)?/, '')}
                            </a>
                          ) : (
                            <span className="text-amber-600/80 italic text-[10.5px]">Pending</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {/* TAB 6: ALL DOCTORS PHOTO & VIDEO UPLOAD FOLDER */}
      {activeTab === 'media' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-gold-600" />
              <h3 className="text-sm font-bold text-navy-900">
                All Uploaded Photos &amp; Videos ({allMedia.length} files)
              </h3>
            </div>
            <button
              onClick={loadAllMedia}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-navy-900"
            >
              Refresh Folder
            </button>
          </div>
          {allMedia.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              No photos or videos uploaded by doctors yet. Doctors can drag &amp; drop files or
              folders on their Individual Edit page.
            </div>
          ) : (
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {allMedia.map((item) => {
                const owner = doctors.find((d) => d.id === item.doctorId);
                const isImg = item.contentType.startsWith('image/');
                const isVid = item.contentType.startsWith('video/');
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col shadow-xs"
                  >
                    <div className="h-40 bg-navy-950 flex items-center justify-center overflow-hidden relative">
                      {isImg ? (
                        <img
                          src={item.url}
                          alt={item.fileName}
                          className="w-full h-full object-cover"
                        />
                      ) : isVid ? (
                        <video
                          src={item.url}
                          controls
                          preload="metadata"
                          className="w-full h-full object-contain bg-black"
                        />
                      ) : null}
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-navy-950/75 text-white text-[10px] font-bold">
                        {item.folderName}
                      </span>
                    </div>
                    <div className="p-3 text-xs space-y-1.5 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="font-bold text-navy-900 truncate">
                          {item.doctorId === 'gsc-2027-shared'
                            ? 'GSC 2027 Shared Album (LP)'
                            : owner
                              ? formatMemberName(owner)
                              : item.doctorId}
                        </p>
                        <p className="text-[11px] text-slate-600 truncate" title={item.fileName}>
                          {item.fileName}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {formatFileSize(item.sizeBytes)} ·{' '}
                          {new Date(item.uploadedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <a
                          href={`${item.url}?download=1`}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-navy-800 hover:text-gold-600"
                        >
                          <Download className="w-3 h-3" />
                          Download
                        </a>
                        <button
                          onClick={async () => {
                            if (await deleteDoctorMediaFile(item.id)) {
                              setAllMedia((prev) => prev.filter((m) => m.id !== item.id));
                            }
                          }}
                          className="p-1 rounded hover:bg-rose-50 text-rose-600"
                          title="Delete file"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: X-RAY POSITIONING PRACTICAL SLOTS (FCFS) & GROUP LEADERS */}
      {activeTab === 'practical' && (() => {
        const participatingDocs = doctors.filter((d) => !d.isInstructor);
        const fcfsDocs = [...participatingDocs].sort((a, b) => {
          const ta = a.eventPreferences.xrayPracticalRequestedAt || '9999';
          const tb = b.eventPreferences.xrayPracticalRequestedAt || '9999';
          if (ta !== tb) return ta.localeCompare(tb);
          return a.lastName.localeCompare(b.lastName);
        });

        const handleAutoAssignFcfs = async () => {
          setAssigningFcfs(true);
          try {
            const counts: Record<string, number> = {};
            for (const s of XRAY_PRACTICAL_SLOTS) counts[s.id] = 0;
            // Count already-assigned slots
            for (const d of participatingDocs) {
              const cur = d.eventPreferences.xrayPracticalAssignedSlot;
              if (cur && counts[cur] !== undefined) counts[cur] += 1;
            }
            for (const d of fcfsDocs) {
              if (d.eventPreferences.xrayPracticalAssignedSlot) continue;
              const top3 = d.eventPreferences.xrayPracticalTop3 || [];
              if (top3.length === 0) continue;
              const chosen = top3.find((sid) => (counts[sid] || 0) < maxPerSlot);
              if (chosen) {
                counts[chosen] = (counts[chosen] || 0) + 1;
                await onSaveDoctor(d.id, {
                  eventPreferences: {
                    ...d.eventPreferences,
                    xrayPracticalAssignedSlot: chosen,
                  },
                });
              }
            }
          } finally {
            setAssigningFcfs(false);
          }
        };

        return (
          <div className="space-y-6">
            {/* 8-Slot Roster Grid */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-navy-950">
                    X-Ray Positioning Practice / Practical — {XRAY_PRACTICAL_SLOTS.length} One-Hour Slots @ Carefree Office
                  </h3>
                  <p className="text-xs text-slate-500">
                    Location: Dr. Dickholtz&apos;s Carefree Office (7301 E. Sundance Trail, Suite B202) ·
                    Wed 5:00 PM, 9:30 PM · Thu 5:30 AM, 6:30 AM, 9:30 PM · Fri 5:30 AM, 6:30 AM, 9:30 PM · Sat 5:30 AM, 6:30 AM
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="text-xs font-semibold text-slate-600 inline-flex items-center gap-1.5">
                    Max / Slot:
                    <input
                      type="number"
                      min={1}
                      max={15}
                      value={maxPerSlot}
                      onChange={(e) => setMaxPerSlot(Math.max(1, Number(e.target.value) || 4))}
                      className="w-14 rounded-lg border border-slate-300 px-2 py-1 text-center font-bold text-navy-900"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={assigningFcfs}
                    onClick={handleAutoAssignFcfs}
                    className="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-gold-300" />
                    {assigningFcfs ? 'Assigning...' : 'Auto-Assign First-Come, First-Served'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {XRAY_PRACTICAL_SLOTS.map((slot) => {
                  const assignedDocs = participatingDocs.filter(
                    (d) => d.eventPreferences.xrayPracticalAssignedSlot === slot.id
                  );
                  const requestedDocs = participatingDocs.filter((d) =>
                    (d.eventPreferences.xrayPracticalTop3 || []).includes(slot.id)
                  );
                  return (
                    <div
                      key={slot.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-navy-800">
                          {slot.day} {slot.date}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                          {assignedDocs.length}/{maxPerSlot}
                        </span>
                      </div>
                      <p className="text-xs font-extrabold text-navy-950">{slot.time}</p>
                      <p className="text-[10px] text-slate-500">
                        {requestedDocs.length} doctor(s) picked in Top 3
                      </p>
                      {assignedDocs.length > 0 ? (
                        <ul className="space-y-1 pt-1 border-t border-slate-200 text-[11px]">
                          {assignedDocs.map((d) => (
                            <li key={d.id} className="font-semibold text-navy-900 truncate">
                              • {formatMemberName(d)}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[10.5px] text-slate-400 italic pt-1 border-t border-slate-200">
                          No doctors assigned yet
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* FCFS Request Queue Table */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-sm font-bold text-navy-900">
                  First-Come, First-Served Request Order ({fcfsDocs.filter((d) => (d.eventPreferences.xrayPracticalTop3 || []).length > 0).length} submitted)
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10.5px]">
                    <tr>
                      <th className="py-2.5 px-4">#</th>
                      <th className="py-2.5 px-4">Doctor</th>
                      <th className="py-2.5 px-4">Requested At</th>
                      <th className="py-2.5 px-4">Top 3 Choices</th>
                      <th className="py-2.5 px-4">Assigned 1-Hr Slot</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {fcfsDocs.map((d, i) => {
                      const top3 = d.eventPreferences.xrayPracticalTop3 || [];
                      return (
                        <tr key={d.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-bold text-slate-400">{i + 1}</td>
                          <td className="py-2.5 px-4 font-bold text-navy-900 whitespace-nowrap">
                            {formatMemberName(d)}
                          </td>
                          <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap text-[11px]">
                            {d.eventPreferences.xrayPracticalRequestedAt
                              ? new Date(d.eventPreferences.xrayPracticalRequestedAt).toLocaleString()
                              : '—'}
                          </td>
                          <td className="py-2.5 px-4">
                            {top3.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {top3.map((sid, idx) => (
                                  <span
                                    key={sid}
                                    className="px-2 py-0.5 rounded bg-navy-50 text-navy-900 border border-navy-200 text-[10.5px] font-semibold"
                                  >
                                    #{idx + 1}{' '}
                                    {XRAY_PRACTICAL_SLOTS.find((s) => s.id === sid)?.shortLabel || sid}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-amber-700 italic">Pending</span>
                            )}
                          </td>
                          <td className="py-2.5 px-4">
                            <select
                              value={d.eventPreferences.xrayPracticalAssignedSlot || ''}
                              onChange={(e) =>
                                onSaveDoctor(d.id, {
                                  eventPreferences: {
                                    ...d.eventPreferences,
                                    xrayPracticalAssignedSlot: e.target.value,
                                  },
                                })
                              }
                              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-500"
                            >
                              <option value="">— Unassigned —</option>
                              {XRAY_PRACTICAL_SLOTS.map((slot) => (
                                <option key={slot.id} value={slot.id}>
                                  {getXraySlotLabel(slot.id)}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Adjustment Practice & Evaluation Group Leaders (Pick 2 per Group) */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-navy-950">
                  Adjustment Practice &amp; Evaluation Group Leaders (30 Min Before Regular Class)
                </h3>
                <p className="text-xs text-slate-500">
                  Thu 8:30 AM · Fri 7:30 AM · Sat 7:30 AM — Click to pick <strong>2 Group Leaders</strong>{' '}
                  per Peer Review Group (auto-syncs to all 4 group members).
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {PEER_REVIEW_TEAMS.map((team) => {
                  const members = team.memberIds
                    .map((mid) => doctors.find((d) => d.id === mid))
                    .filter((d): d is DoctorProfile => Boolean(d));
                  const firstMember = members[0];
                  const leaders = firstMember?.eventPreferences.adjustmentGroupLeaders || [];

                  const toggleLeader = async (memberId: string) => {
                    if (!firstMember) return;
                    const exists = leaders.includes(memberId);
                    const next = exists
                      ? leaders.filter((id) => id !== memberId)
                      : leaders.length >= 2
                        ? [leaders[1], memberId]
                        : [...leaders, memberId];
                    await onSaveDoctor(firstMember.id, {
                      eventPreferences: {
                        ...firstMember.eventPreferences,
                        adjustmentGroupLeaders: next,
                      },
                    });
                  };

                  return (
                    <div
                      key={team.teamNumber}
                      className="rounded-xl border border-violet-200 bg-violet-50/30 p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-navy-950">{team.name}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            leaders.length === 2
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {leaders.length}/2 Leaders
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {members.map((m) => {
                          const idx = leaders.indexOf(m.id);
                          const active = idx >= 0;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => void toggleLeader(m.id)}
                              className={`w-full px-3 py-2 rounded-lg border text-left text-xs font-bold flex items-center justify-between transition-all ${
                                active
                                  ? 'bg-violet-700 text-white border-violet-800'
                                  : 'bg-white text-navy-900 border-slate-200 hover:border-violet-400'
                              }`}
                            >
                              <span className="truncate flex items-center gap-1.5">
                                <span>{formatMemberName(m)}</span>
                                {team.leaderIds.includes(m.id) && (
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold shrink-0 ${
                                      active
                                        ? 'bg-rose-500 text-white'
                                        : 'bg-rose-100 text-rose-800'
                                    }`}
                                  >
                                    Sheet Red Leader
                                  </span>
                                )}
                              </span>
                              <span className={`text-[10px] ${active ? 'text-gold-300' : 'text-slate-400'}`}>
                                {active ? `★ Leader #${idx + 1}` : 'Select'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* TAB: INSTRUCTOR REIMBURSEMENTS (GSC AGREEMENT CAPS) */}
      {activeTab === 'reimbursements' && (() => {
        const facultyDocs = doctors.filter(
          (d) => d.credential === 'GSC Instructor' || d.credential === 'GSC Director'
        );
        const allReceipts = facultyDocs.flatMap((d) =>
          (d.reimbursementReceipts || []).map((r) => ({ doctor: d, receipt: r }))
        ).sort((a, b) => (b.receipt.uploadedAt || '').localeCompare(a.receipt.uploadedAt || ''));

        const grandReimbursable = facultyDocs.reduce(
          (sum, d) => sum + computeReimbursementTotals(d.reimbursementReceipts).totalReimbursable,
          0
        );
        const grandSubmitted = facultyDocs.reduce(
          (sum, d) => sum + computeReimbursementTotals(d.reimbursementReceipts).totalSubmitted,
          0
        );

        const updateReceipt = async (
          doc: DoctorProfile,
          receiptId: string,
          patch: { status?: ReimbursementStatus; adminNote?: string }
        ) => {
          const current = doc.reimbursementReceipts || [];
          const next = current.map((r) => (r.id === receiptId ? { ...r, ...patch } : r));
          await onSaveDoctor(doc.id, { reimbursementReceipts: next });
        };

        return (
          <div className="space-y-6">
            {/* Policy Summary Banner */}
            <div className="bg-white rounded-2xl border border-gold-200 shadow-card p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-extrabold text-navy-950">
                  GSC 2027 Instructor Reimbursement Tracker (Agreed Categories &amp; Caps)
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  <strong>Hotel:</strong> Booked &amp; paid directly by GSC (Tue Feb 2 – Sun Feb 7, 2027) ·{' '}
                  <strong>Airfare Cap:</strong> $500 · <strong>Transportation Cap:</strong> $300 ·{' '}
                  <strong>Approved Course Supplies:</strong> Actual receipt
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-right">
                  <p className="text-[10px] font-bold uppercase text-slate-500">Total Submitted</p>
                  <p className="text-base font-extrabold text-navy-950 tabular-nums">
                    ${grandSubmitted.toFixed(2)}
                  </p>
                </div>
                <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-right">
                  <p className="text-[10px] font-bold uppercase text-emerald-700">
                    Total Reimbursable (Capped)
                  </p>
                  <p className="text-base font-extrabold text-emerald-900 tabular-nums">
                    ${grandReimbursable.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>

            {/* Per-Instructor Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {facultyDocs.map((d) => {
                const t = computeReimbursementTotals(d.reimbursementReceipts);
                const count = (d.reimbursementReceipts || []).length;
                return (
                  <div
                    key={d.id}
                    className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-extrabold text-navy-950">
                            {formatMemberName(d)}
                          </p>
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                            Hotel: Booked by GSC (Tue–Sun)
                          </span>
                        </div>
                        <span className="text-[10.5px] font-bold text-slate-500">
                          {count} {count === 1 ? 'rcpt' : 'rcpts'}
                        </span>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-slate-100 text-[11.5px]">
                        <div className="flex justify-between">
                          <span className="text-slate-600">Airfare ($500 cap):</span>
                          <strong className="text-navy-950 tabular-nums">
                            ${t.byCategory.airfare.reimbursable.toFixed(2)}
                            {t.byCategory.airfare.submitted > 500 && (
                              <span className="text-[10px] text-amber-700 ml-1">
                                (${t.byCategory.airfare.submitted.toFixed(0)} sub)
                              </span>
                            )}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-600">Transport ($300 cap):</span>
                          <strong className="text-navy-950 tabular-nums">
                            ${t.byCategory.transportation.reimbursable.toFixed(2)}
                            {t.byCategory.transportation.submitted > 300 && (
                              <span className="text-[10px] text-amber-700 ml-1">
                                (${t.byCategory.transportation.submitted.toFixed(0)} sub)
                              </span>
                            )}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-600">Course Supplies:</span>
                          <strong className="text-navy-950 tabular-nums">
                            ${t.byCategory.course_supplies.reimbursable.toFixed(2)}
                          </strong>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-400">Reimbursable</p>
                        <p className="text-base font-extrabold text-emerald-800 tabular-nums">
                          ${t.totalReimbursable.toFixed(2)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onEditDoctor(d)}
                        className="px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-[11px] font-bold"
                      >
                        Open Page
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* All Instructor Receipts Review Table */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-sm font-bold text-navy-900">
                  Uploaded Instructor Receipts ({allReceipts.length})
                </h3>
              </div>
              {allReceipts.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-500">
                  No instructor reimbursement receipts uploaded yet. Instructors can upload receipts
                  directly from their Individual Page under &ldquo;Instructor Expense
                  Reimbursements&rdquo;.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10.5px]">
                      <tr>
                        <th className="py-2.5 px-4">Instructor</th>
                        <th className="py-2.5 px-4">Category</th>
                        <th className="py-2.5 px-4">Date</th>
                        <th className="py-2.5 px-4">Vendor &amp; Description</th>
                        <th className="py-2.5 px-4 text-right">Amount</th>
                        <th className="py-2.5 px-4">Receipt File</th>
                        <th className="py-2.5 px-4">Status</th>
                        <th className="py-2.5 px-4">Admin Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {allReceipts.map(({ doctor: doc, receipt: r }) => {
                        const spec =
                          REIMBURSEMENT_CATEGORIES.find((c) => c.key === r.category) ||
                          REIMBURSEMENT_CATEGORIES[0];
                        return (
                          <tr key={`${doc.id}-${r.id}`} className="hover:bg-slate-50/70">
                            <td className="py-2.5 px-4 font-bold text-navy-900 whitespace-nowrap">
                              {formatMemberName(doc)}
                            </td>
                            <td className="py-2.5 px-4 whitespace-nowrap">
                              <span className="px-2 py-0.5 rounded bg-navy-50 text-navy-900 border border-navy-200 text-[10.5px] font-bold">
                                {spec.shortLabel}
                                {spec.cap !== null ? ` ($${spec.cap})` : ''}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">{r.date}</td>
                            <td className="py-2.5 px-4">
                              <p className="font-bold text-navy-950">{r.vendor}</p>
                              {r.description && (
                                <p className="text-[11px] text-slate-500">{r.description}</p>
                              )}
                            </td>
                            <td className="py-2.5 px-4 text-right font-extrabold text-navy-950 tabular-nums whitespace-nowrap">
                              ${Number(r.amount || 0).toFixed(2)}
                            </td>
                            <td className="py-2.5 px-4 whitespace-nowrap">
                              {r.fileUrl ? (
                                <a
                                  href={r.fileUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-navy-700 hover:text-gold-600 font-bold"
                                >
                                  Open
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                            <td className="py-2.5 px-4 whitespace-nowrap">
                              <select
                                value={r.status}
                                onChange={(e) =>
                                  void updateReceipt(doc, r.id, {
                                    status: e.target.value as ReimbursementStatus,
                                  })
                                }
                                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-500"
                              >
                                <option value="submitted">Submitted</option>
                                <option value="approved">Approved</option>
                                <option value="reimbursed">Reimbursed ✓</option>
                                <option value="needs_info">Needs Info</option>
                              </select>
                            </td>
                            <td className="py-2.5 px-4 min-w-[180px]">
                              <input
                                type="text"
                                defaultValue={r.adminNote || ''}
                                onBlur={(e) => {
                                  const nextNote = e.target.value.trim();
                                  if (nextNote !== (r.adminNote || '')) {
                                    void updateReceipt(doc, r.id, { adminNote: nextNote });
                                  }
                                }}
                                placeholder="Check #, Zelle date, note..."
                                className="w-full rounded-lg border border-slate-200 bg-slate-50 focus:bg-white px-2.5 py-1 text-[11px] focus:outline-none focus:ring-2 focus:ring-navy-500"
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
};
