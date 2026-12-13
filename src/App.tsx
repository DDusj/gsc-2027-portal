import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  Edit3,
  ExternalLink,
  Globe2,
  LogOut,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
} from 'lucide-react';
import { BASE_DOCTORS } from './data/doctors';
import {
  getDoctorPeerTeams,
  getManagedTeamMemberIds,
  isPeerTeamLeader,
} from './data/peerReviewTeams';
import {
  AuthSessionState,
  CandidacyLevel,
  CaseUploadNotification,
  DoctorOverride,
  DoctorProfile,
  OverridesRecord,
} from './types';
import {
  CANDIDACY_LEVELS,
  getCompletionReport,
  mergeDoctorWithOverride,
  sortDoctors,
} from './utils/doctorHelpers';
import { loadOverrides, replaceAllOverrides, saveDoctorOverride } from './utils/storage';
import { fetchAuthMe, signOutPortal } from './utils/authApi';
import { fetchCaseNotifications, markCaseNotificationsRead } from './utils/caseNotifyApi';
import { ParticipantMap } from './components/ParticipantMap';
import { DoctorCard } from './components/DoctorCard';
import { DoctorDetailModal } from './components/DoctorDetailModal';
import { DoctorEditorView } from './components/DoctorEditorView';
import { AdminDashboard } from './components/AdminDashboard';
import { CertificationGantt } from './components/CertificationGantt';
import { EventLandingPage } from './components/EventLandingPage';
import { SessionParticipationView } from './components/SessionParticipationView';
import { ReadingAssignmentView } from './components/ReadingAssignmentView';
import { LoginGate } from './components/LoginGate';
import { PwaInstallButton } from './components/PwaInstallButton';

type ActiveRoute =
  | { view: 'home' }
  | { view: 'directory' }
  | { view: 'progress' }
  | { view: 'sessions' }
  | { view: 'reading' }
  | {
      view: 'edit';
      doctorId: string;
      caseTab?: 'peer_review' | 'gsc_2027';
      focusCases?: boolean;
      focusSection?: string;
    }
  | { view: 'admin' };

function parseHash(): ActiveRoute {
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (hash.startsWith('admin')) {
    return { view: 'admin' };
  }
  if (hash.startsWith('directory')) {
    return { view: 'directory' };
  }
  if (hash.startsWith('progress')) {
    return { view: 'progress' };
  }
  if (hash.startsWith('sessions')) {
    return { view: 'sessions' };
  }
  if (hash.startsWith('reading')) {
    return { view: 'reading' };
  }
  if (hash.startsWith('edit/')) {
    const [pathPart, queryPart] = hash.slice('edit/'.length).split('?');
    const id = pathPart;
    const params = new URLSearchParams(queryPart || '');
    const tabParam = params.get('tab');
    const caseTab =
      tabParam === 'peer_review' || tabParam === 'gsc_2027' ? tabParam : undefined;
    const sectionParam = params.get('section') || undefined;
    const focusCases = sectionParam === 'case-uploads' || Boolean(caseTab);
    const focusSection = sectionParam && sectionParam !== 'case-uploads' ? sectionParam : undefined;
    if (id && BASE_DOCTORS.some((d) => d.id === id)) {
      return { view: 'edit', doctorId: id, caseTab, focusCases, focusSection };
    }
    return { view: 'edit', doctorId: BASE_DOCTORS[0].id, caseTab, focusCases, focusSection };
  }
  if (hash === 'edit') {
    return { view: 'edit', doctorId: BASE_DOCTORS[0].id };
  }
  return { view: 'home' };
}

export default function App() {
  const [auth, setAuth] = useState<AuthSessionState | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [route, setRoute] = useState<ActiveRoute>(() => parseHash());
  const [overrides, setOverrides] = useState<OverridesRecord>({});
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<
    'all' | 'instructors' | 'team_leaders' | CandidacyLevel
  >('all');
  const [selectedDoctor, setSelectedDoctor] = useState<DoctorProfile | null>(null);
  const [focusedMapDoctorId, setFocusedMapDoctorId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<CaseUploadNotification[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [focusCaseKey, setFocusCaseKey] = useState(0);
  const [focusSectionKey, setFocusSectionKey] = useState(0);
  const mapSectionRef = useRef<HTMLDivElement | null>(null);

  const refreshAuth = useCallback(async () => {
    try {
      const state = await fetchAuthMe();
      setAuth(state);
    } catch {
      setAuth({ googleClientId: '', authenticated: false, user: null });
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const isApprovedUser = Boolean(
    auth?.authenticated &&
      auth.user &&
      (auth.user.accessLevel === 'admin' ||
        auth.user.accessLevel === 'instructor' ||
        auth.user.accessLevel === 'team_leader' ||
        auth.user.accessLevel === 'member')
  );

  const refreshNotifications = useCallback(async () => {
    const list = await fetchCaseNotifications();
    setNotifications(list);
  }, []);

  // Load persisted overrides & case upload notifications after approved Google Login
  useEffect(() => {
    if (isApprovedUser) {
      loadOverrides().then(setOverrides);
      void refreshNotifications();
    }
  }, [isApprovedUser, refreshNotifications]);

  // Trigger focus into X-Ray Case Uploads or target section when deep-linked via URL hash query
  useEffect(() => {
    if (route.view === 'edit' && route.focusCases) {
      setFocusCaseKey((k) => k + 1);
    }
    if (route.view === 'edit' && route.focusSection) {
      setFocusSectionKey((k) => k + 1);
    }
  }, [route]);

  // Sync browser hash navigation
  useEffect(() => {
    const onHashChange = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: ActiveRoute) => {
    if (next.view === 'home') {
      window.location.hash = '/';
    } else if (next.view === 'directory') {
      window.location.hash = '/directory';
    } else if (next.view === 'progress') {
      window.location.hash = '/progress';
    } else if (next.view === 'sessions') {
      window.location.hash = '/sessions';
    } else if (next.view === 'reading') {
      window.location.hash = '/reading';
    } else if (next.view === 'admin') {
      window.location.hash = '/admin';
    } else {
      const sp = new URLSearchParams();
      if (next.focusCases || next.caseTab) {
        sp.set('section', 'case-uploads');
        if (next.caseTab) sp.set('tab', next.caseTab);
      } else if (next.focusSection) {
        sp.set('section', next.focusSection);
      }
      const qs = sp.toString() ? `?${sp.toString()}` : '';
      window.location.hash = `/edit/${next.doctorId}${qs}`;
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Merge base dataset with live doctor edits, always sorted Instructors first -> Higher level next
  const doctors = useMemo(() => {
    const merged = BASE_DOCTORS.map((doc) => mergeDoctorWithOverride(doc, overrides[doc.id]));
    return sortDoctors(merged);
  }, [overrides]);

  const handleSaveDoctor = useCallback(
    async (id: string, patch: DoctorOverride) => {
      const prevDoc = doctors.find((d) => d.id === id);
      const prevMateId =
        prevDoc?.eventPreferences.roommateStatus === 'Matched'
          ? prevDoc.eventPreferences.roommateDoctorId || ''
          : '';
      const hasRoommatePatch =
        patch.eventPreferences !== undefined &&
        ('roommateDoctorId' in patch.eventPreferences ||
          'roommateStatus' in patch.eventPreferences);
      const nextMateId =
        patch.eventPreferences?.roommateStatus === 'Matched'
          ? patch.eventPreferences?.roommateDoctorId || ''
          : '';

      let nextOverrides = await saveDoctorOverride(id, patch, overrides);

      // Two-way sync roommate pairing between GSC 2027 members
      if (hasRoommatePatch && nextMateId !== prevMateId) {
        // 1. Unlink previous roommate if they were paired with this doctor
        if (prevMateId && prevMateId !== id) {
          const oldMate = doctors.find((d) => d.id === prevMateId);
          if (oldMate && oldMate.eventPreferences.roommateDoctorId === id) {
            nextOverrides = await saveDoctorOverride(
              prevMateId,
              {
                eventPreferences: {
                  ...oldMate.eventPreferences,
                  roommateStatus: '',
                  roommateDoctorId: '',
                },
              },
              nextOverrides
            );
          }
        }
        // 2. Link new roommate back to this doctor (and clear any previous link on new roommate)
        if (nextMateId && nextMateId !== id) {
          const newMate = doctors.find((d) => d.id === nextMateId);
          if (newMate) {
            const oldPartnerOfNewMate = newMate.eventPreferences.roommateDoctorId || '';
            if (oldPartnerOfNewMate && oldPartnerOfNewMate !== id) {
              const third = doctors.find((d) => d.id === oldPartnerOfNewMate);
              if (third && third.eventPreferences.roommateDoctorId === nextMateId) {
                nextOverrides = await saveDoctorOverride(
                  oldPartnerOfNewMate,
                  {
                    eventPreferences: {
                      ...third.eventPreferences,
                      roommateStatus: '',
                      roommateDoctorId: '',
                    },
                  },
                  nextOverrides
                );
              }
            }
            nextOverrides = await saveDoctorOverride(
              nextMateId,
              {
                eventPreferences: {
                  ...newMate.eventPreferences,
                  roommateStatus: 'Matched',
                  roommateDoctorId: id,
                },
              },
              nextOverrides
            );
          }
        }
      }

      // Sync 2 Adjustment Practice Group Leaders across all members of the doctor's Peer Review Group
      const hasLeadersPatch =
        patch.eventPreferences !== undefined &&
        'adjustmentGroupLeaders' in patch.eventPreferences;
      if (hasLeadersPatch) {
        const prevLeaders = (prevDoc?.eventPreferences.adjustmentGroupLeaders || []).join(',');
        const nextLeadersArr = (patch.eventPreferences?.adjustmentGroupLeaders || []).slice(0, 2);
        const nextLeaders = nextLeadersArr.join(',');
        if (nextLeaders !== prevLeaders) {
          const teams = getDoctorPeerTeams(id);
          const groupMemberIds = new Set<string>();
          for (const t of teams) {
            for (const mid of t.memberIds) {
              if (mid !== id) groupMemberIds.add(mid);
            }
          }
          for (const mid of groupMemberIds) {
            const mate = doctors.find((d) => d.id === mid);
            if (!mate) continue;
            nextOverrides = await saveDoctorOverride(
              mid,
              {
                eventPreferences: {
                  ...mate.eventPreferences,
                  adjustmentGroupLeaders: nextLeadersArr,
                },
              },
              nextOverrides
            );
          }
        }
      }

      setOverrides(nextOverrides);
    },
    [overrides, doctors]
  );

  const handleImportOverrides = useCallback(async (next: OverridesRecord) => {
    const saved = await replaceAllOverrides(next);
    setOverrides(saved);
  }, []);

  const handleEditDoctor = useCallback(
    (doc: DoctorProfile) => {
      navigate({ view: 'edit', doctorId: doc.id });
    },
    [navigate]
  );

  const handleLocateOnMap = useCallback(
    (doc: DoctorProfile) => {
      if (route.view !== 'directory') {
        navigate({ view: 'directory' });
      }
      setFocusedMapDoctorId(null);
      setTimeout(() => {
        setFocusedMapDoctorId(doc.id);
        mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    },
    [route.view, navigate]
  );

  const filteredDoctors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return doctors.filter((doc) => {
      if (tierFilter === 'instructors' && !doc.isInstructor) return false;
      if (tierFilter === 'team_leaders' && (doc.isInstructor || !isPeerTeamLeader(doc.id))) {
        return false;
      }
      if (
        tierFilter !== 'all' &&
        tierFilter !== 'instructors' &&
        tierFilter !== 'team_leaders' &&
        (doc.isInstructor || doc.candidacyLevel !== tierFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        `${doc.firstName} ${doc.lastName}`.toLowerCase().includes(q) ||
        doc.clinicName.toLowerCase().includes(q) ||
        doc.city.toLowerCase().includes(q) ||
        doc.stateRegion.toLowerCase().includes(q) ||
        doc.country.toLowerCase().includes(q) ||
        doc.candidacyLevel.toLowerCase().includes(q)
      );
    });
  }, [doctors, search, tierFilter]);

  // Group filtered doctors cleanly: Instructors first, then each candidacy level in descending order
  const groupedSections = useMemo(() => {
    const groups: {
      id: string;
      title: string;
      subtitle: string;
      isInstructorGroup?: boolean;
      items: DoctorProfile[];
    }[] = [];

    const instructors = filteredDoctors.filter((d) => d.isInstructor);
    if (instructors.length > 0) {
      groups.push({
        id: 'instructors',
        title: 'GSC Chair, Director & Instructors',
        subtitle: 'Leadership & Board Certified NUCCA Faculty leading GSC 2027',
        isInstructorGroup: true,
        items: instructors,
      });
    }

    const levelSubtitles: Record<CandidacyLevel, string> = {
      'GSC Chair': 'Chair of the Gregory Standard',
      'Board Certified': 'Board Certified NUCCA Participating Doctors',
      'Board Cert Candidacy': 'Passed Level 3 — Working on NUCCA Board Certification',
      'Level 3 Candidacy': 'Passed Level 2 — Working on Level 3',
      'Level 2 Candidacy': 'Passed Level 1 — Working on Level 2',
      'Level 1 Candidacy': 'Working on Level 1',
      'Working on Level 1': 'Doctors Working on Level 1',
    };

    CANDIDACY_LEVELS.forEach((lvl) => {
      const items = filteredDoctors.filter((d) => !d.isInstructor && d.candidacyLevel === lvl);
      if (items.length > 0) {
        groups.push({
          id: lvl,
          title: lvl === 'Board Certified' ? 'Board Certified Doctors' : lvl,
          subtitle: levelSubtitles[lvl],
          items,
        });
      }
    });

    return groups;
  }, [filteredDoctors]);

  const summaryStats = useMemo(() => {
    const countries = new Set(doctors.map((d) => d.country).filter(Boolean)).size;
    const instructors = doctors.filter((d) => d.isInstructor).length;
    const teamLeaders = doctors.filter((d) => !d.isInstructor && isPeerTeamLeader(d.id)).length;
    const avgCompletion = Math.round(
      doctors.reduce((acc, d) => acc + getCompletionReport(d).percentage, 0) /
        Math.max(1, doctors.length)
    );
    return { countries, instructors, teamLeaders, avgCompletion };
  }, [doctors]);

  const handleSignOut = useCallback(async () => {
    await signOutPortal();
    await refreshAuth();
  }, [refreshAuth]);

  if (authLoading || !auth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 mx-auto rounded-xl bg-navy-900 text-gold-300 font-display font-bold flex items-center justify-center animate-pulse">
            GSC
          </div>
          <p className="text-xs font-semibold text-slate-500">Verifying GSC 2027 access...</p>
        </div>
      </div>
    );
  }

  if (!isApprovedUser || !auth.user) {
    return <LoginGate auth={auth} onAuthChange={setAuth} onRefresh={refreshAuth} />;
  }

  const currentUser = auth.user;

  // Normalize display identity (e.g. nuccajp@gmail.com -> Dr. Daiki Ishiyama, Admin · Director · Instructor)
  const currentUserEmailLower = currentUser.email.trim().toLowerCase();
  const isDaikiAccount =
    currentUserEmailLower === 'nuccajp@gmail.com' ||
    currentUserEmailLower === 'dr.daikii@gmail.com' ||
    currentUserEmailLower === 'daiki.dc@gmail.com' ||
    currentUserEmailLower === 'dr.daikii@nucca.jp' ||
    currentUser.doctorId === 'daiki-ishiyama';
  const isLisaAccount =
    currentUserEmailLower === 'ldickholtz@comcast.net' ||
    currentUserEmailLower === 'lisa@dickholtzhw.com' ||
    currentUser.doctorId === 'lisa-dickholtz';

  const displayUserName = isDaikiAccount
    ? 'Dr. Daiki Ishiyama'
    : isLisaAccount
      ? 'Lisa Dickholtz'
      : currentUser.name;
  // Role-based access tiers:
  // 1. Admin (Lisa Dickholtz & Dr. Daiki ONLY) -> ALL pages & ALL edit screens
  // 2. GSC Directors & Instructors -> ALL pages except Admin & ALL edit screens
  // 3. Team Leaders (role === 'team_leader' OR assigned Red Team Leader in Peer Review sheet)
  //    -> LP, Chart & Individual Edit screens for THEMSELVES + ALL MEMBERS OF THEIR PEER REVIEW GROUP
  // 4. Participants (member) -> ONLY LP (Event), Certification Chart, & OWN Individual Page
  //    AND Participants MUST complete 100% of their profile info BEFORE entering LP!
  const isAdmin = currentUser.isAdmin;
  const isFaculty = !isAdmin && currentUser.accessLevel === 'instructor';
  const canAccessFacultyPages = isAdmin || isFaculty;

  const matchedUserDoctor = (() => {
    if (currentUser.doctorId) {
      const byId = doctors.find((d) => d.id === currentUser.doctorId);
      if (byId) return byId;
    }
    const em = currentUser.email.trim().toLowerCase();
    const byEmail = doctors.find((d) => d.email.trim().toLowerCase() === em);
    if (byEmail) return byEmail;
    if (em === 'nuccajp@gmail.com' || em === 'daiki.dc@gmail.com') {
      return doctors.find((d) => d.id === 'daiki-ishiyama') || null;
    }
    if (em === 'ldickholtz@comcast.net') {
      return doctors.find((d) => d.id === 'lisa-dickholtz') || null;
    }
    return null;
  })();

  const isTeamLeaderUser =
    !isAdmin &&
    !isFaculty &&
    (currentUser.accessLevel === 'team_leader' ||
      Boolean(matchedUserDoctor && isPeerTeamLeader(matchedUserDoctor.id)));
  const isParticipant = !isAdmin && !isFaculty;

  const leaderPrimaryTeam = matchedUserDoctor ? getDoctorPeerTeams(matchedUserDoctor.id)[0] : null;
  const displayUserRole = isDaikiAccount
    ? 'Admin · Director · Instructor'
    : isLisaAccount
      ? 'Admin · Chair of the GSC'
      : currentUser.accessLevel === 'instructor'
        ? 'GSC Instructor'
        : isTeamLeaderUser
          ? `Team Leader${leaderPrimaryTeam ? ` · Group ${leaderPrimaryTeam.teamNumber}` : ''}`
          : currentUser.accessLevel.toUpperCase();

  // Edit screen permissions:
  // - Admin / Faculty: all doctors
  // - Team Leader: themselves + all members of their Peer Review Group (to support their team!)
  // - Regular Participant: only their own edit screen
  const allowedEditDoctorIds = (() => {
    if (canAccessFacultyPages || !matchedUserDoctor) {
      return doctors.map((d) => d.id);
    }
    if (isTeamLeaderUser) {
      return getManagedTeamMemberIds(
        matchedUserDoctor.id,
        currentUser.accessLevel === 'team_leader'
      );
    }
    return [matchedUserDoctor.id];
  })();
  const allowedEditDoctorSet = new Set(allowedEditDoctorIds);

  const participantNeedsCompletion =
    isParticipant &&
    Boolean(matchedUserDoctor) &&
    !getCompletionReport(matchedUserDoctor!).isComplete;

  // Compute safe active route honoring role restrictions & participant completion gate
  let effectiveRoute: ActiveRoute = route;
  if (participantNeedsCompletion && matchedUserDoctor) {
    // Allow Team Leaders to still support their own teammates even while finishing their own profile,
    // otherwise keep them on their own profile until 100% complete
    if (
      isTeamLeaderUser &&
      route.view === 'edit' &&
      allowedEditDoctorSet.has(route.doctorId)
    ) {
      effectiveRoute = route;
    } else {
      effectiveRoute = { view: 'edit', doctorId: matchedUserDoctor.id };
    }
  } else if (isParticipant) {
    if (
      route.view === 'directory' ||
      route.view === 'sessions' ||
      route.view === 'reading' ||
      route.view === 'admin'
    ) {
      effectiveRoute = { view: 'home' };
    } else if (
      route.view === 'edit' &&
      matchedUserDoctor &&
      !allowedEditDoctorSet.has(route.doctorId)
    ) {
      effectiveRoute = { view: 'edit', doctorId: matchedUserDoctor.id };
    }
  } else if (isFaculty && route.view === 'admin') {
    effectiveRoute = { view: 'home' };
  }

  const defaultEditDoctorId =
    matchedUserDoctor?.id || (route.view === 'edit' ? route.doctorId : doctors[0].id);

  return (
    <div className="min-h-screen flex flex-col bg-white text-navy-900">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 text-navy-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <button
            onClick={() => {
              if (participantNeedsCompletion && matchedUserDoctor) {
                navigate({ view: 'edit', doctorId: matchedUserDoctor.id });
              } else {
                navigate({ view: 'home' });
              }
            }}
            className="flex items-center gap-3 text-left group shrink-0"
          >
            <div className="w-11 h-11 rounded-xl bg-white border border-slate-200/90 p-0.5 flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform overflow-hidden shrink-0">
              <img
                src="/images/gsc-logo.png"
                alt="The Gregory Standard — Next Level Performance"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="leading-tight">
              <div className="text-sm sm:text-base font-extrabold tracking-tight text-navy-950 whitespace-nowrap">
                GSC 2027
              </div>
              <div className="text-[11px] sm:text-xs font-semibold text-gold-600 whitespace-nowrap">
                The Gregory Standard
              </div>
            </div>
          </button>

          <nav className="flex items-center gap-1 sm:gap-1.5">
            <button
              disabled={participantNeedsCompletion}
              title={
                participantNeedsCompletion
                  ? 'Complete 100% of your individual profile first to enter the Event LP'
                  : 'Event Landing Page'
              }
              onClick={() => navigate({ view: 'home' })}
              className={`px-2.5 sm:px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-all ${
                participantNeedsCompletion
                  ? 'text-slate-300 cursor-not-allowed'
                  : effectiveRoute.view === 'home'
                    ? 'bg-navy-900 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-navy-950'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span>Event</span>
            </button>
            {canAccessFacultyPages && (
              <button
                onClick={() => navigate({ view: 'directory' })}
                className={`px-2.5 sm:px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-all ${
                  effectiveRoute.view === 'directory'
                    ? 'bg-navy-900 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-navy-950'
                }`}
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Member Directory</span>
                <span className="sm:hidden">Members</span>
              </button>
            )}
            <button
              disabled={participantNeedsCompletion}
              title={
                participantNeedsCompletion
                  ? 'Complete 100% of your individual profile first'
                  : 'Certification Progress Chart'
              }
              onClick={() => navigate({ view: 'progress' })}
              className={`px-2.5 sm:px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-all ${
                participantNeedsCompletion
                  ? 'text-slate-300 cursor-not-allowed'
                  : effectiveRoute.view === 'progress'
                    ? 'bg-navy-900 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-navy-950'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">Certification Chart</span>
              <span className="md:hidden">Chart</span>
            </button>
            {canAccessFacultyPages && (
              <button
                onClick={() => navigate({ view: 'sessions' })}
                className={`px-2.5 sm:px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-all ${
                  effectiveRoute.view === 'sessions'
                    ? 'bg-navy-900 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-navy-950'
                }`}
              >
                <Video className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden md:inline">GSC Sessions</span>
                <span className="md:hidden">Sessions</span>
              </button>
            )}
            {canAccessFacultyPages && (
              <button
                onClick={() => navigate({ view: 'reading' })}
                className={`px-2.5 sm:px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-all ${
                  effectiveRoute.view === 'reading'
                    ? 'bg-navy-900 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-navy-950'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden md:inline">Reading</span>
                <span className="md:hidden">Read</span>
              </button>
            )}
            <button
              onClick={() =>
                navigate({
                  view: 'edit',
                  doctorId: defaultEditDoctorId,
                })
              }
              className={`px-2.5 sm:px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-all ${
                effectiveRoute.view === 'edit'
                  ? 'bg-gold-500 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-navy-950'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden lg:inline">My Profile</span>
              <span className="lg:hidden">Edit</span>
            </button>
            {isAdmin && (
              <button
                onClick={() => navigate({ view: 'admin' })}
                className={`px-2.5 sm:px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-all ${
                  effectiveRoute.view === 'admin'
                    ? 'bg-gold-500 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-navy-950'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Admin</span>
              </button>
            )}
            <div className="pl-2 ml-1 border-l border-slate-200 flex items-center gap-2 relative">
              <PwaInstallButton />
              {/* X-Ray Upload Notification Bell */}
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  void refreshNotifications();
                }}
                title="X-Ray Case Upload Notifications"
                className="relative p-1.5 rounded-lg text-slate-600 hover:text-navy-950 hover:bg-slate-100 transition-colors"
              >
                <Bell className="w-4 h-4" />
                {notifications.filter((n) => !n.isRead).length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[9.5px] font-extrabold flex items-center justify-center shadow-xs">
                    {notifications.filter((n) => !n.isRead).length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-11 w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-2xl z-50 overflow-hidden">
                  <div className="px-4 py-3 bg-navy-950 text-white flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold">X-Ray Upload Notifications</p>
                      <p className="text-[10px] text-navy-200">
                        Peer Review &amp; GSC 2027 Case Links
                      </p>
                    </div>
                    {notifications.some((n) => !n.isRead) && (
                      <button
                        type="button"
                        onClick={async () => {
                          await markCaseNotificationsRead({ markAll: true });
                          setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
                        }}
                        className="text-[10.5px] font-bold text-gold-300 hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">
                        No X-ray case uploads yet. When a teammate or candidate uploads X-rays,
                        direct links will appear here.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-3.5 space-y-2 ${n.isRead ? 'bg-white' : 'bg-gold-50/40'}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                                    n.category === 'gsc_2027'
                                      ? 'bg-rose-100 text-rose-800'
                                      : 'bg-sky-100 text-sky-900'
                                  }`}
                                >
                                  {n.category === 'gsc_2027' ? 'GSC 2027' : 'Peer Review'}
                                </span>
                                <span className="text-xs font-bold text-navy-950 truncate">
                                  {n.doctorName}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-600 mt-0.5">
                                {n.setTitle} · {n.files.length} file
                                {n.files.length !== 1 ? 's' : ''} uploaded
                              </p>
                            </div>
                            <span className="text-[9.5px] text-slate-400 shrink-0">
                              {new Date(n.createdAt).toLocaleDateString()}
                            </span>
                          </div>

                          {n.files.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {n.files.map((f, fi) => (
                                <a
                                  key={fi}
                                  href={f.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-navy-900 hover:text-white text-[10px] font-semibold text-navy-800 inline-flex items-center gap-1 transition-colors"
                                >
                                  {f.label}
                                  <ExternalLink className="w-2.5 h-2.5" />
                                </a>
                              ))}
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-2 pt-0.5">
                            <button
                              type="button"
                              onClick={async () => {
                                setNotifOpen(false);
                                if (!n.isRead) {
                                  await markCaseNotificationsRead({ id: n.id });
                                  setNotifications((prev) =>
                                    prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x))
                                  );
                                }
                                navigate({
                                  view: 'edit',
                                  doctorId: n.doctorId,
                                  caseTab: n.category === 'gsc_2027' ? 'gsc_2027' : 'peer_review',
                                  focusCases: true,
                                });
                              }}
                              className="px-3 py-1 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-[11px] font-bold"
                            >
                              Open Case &amp; Comment →
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              <div className="hidden xl:flex flex-col items-end leading-tight mr-0.5">
                <span className="text-[11px] font-bold text-navy-950">{displayUserName}</span>
                <span className="text-[9.5px] font-semibold text-gold-700">{displayUserRole}</span>
              </div>
              {currentUser.picture ? (
                <img
                  src={currentUser.picture}
                  alt={displayUserName}
                  title={`${displayUserName} (${currentUser.email}) — ${displayUserRole}`}
                  className="w-7 h-7 rounded-full border border-slate-200"
                />
              ) : (
                <div
                  title={`${displayUserName} (${currentUser.email}) — ${displayUserRole}`}
                  className="w-7 h-7 rounded-full bg-navy-900 text-gold-300 text-[11px] font-bold flex items-center justify-center"
                >
                  {displayUserName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign out"
                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </nav>
        </div>
      </header>

      {/* Main Page Content */}
      <main className="flex-1 bg-white">
        {effectiveRoute.view === 'home' && (
          <EventLandingPage
            doctors={doctors}
            canAccessDirectory={canAccessFacultyPages}
            onGoDirectory={() => navigate({ view: 'directory' })}
            onGoProgress={() => navigate({ view: 'progress' })}
            onGoEdit={(id, focusSection) =>
              navigate({ view: 'edit', doctorId: id ?? defaultEditDoctorId, focusSection })
            }
          />
        )}

        {effectiveRoute.view === 'directory' && canAccessFacultyPages && (
          <>
            {/* Member Directory Header */}
            <section className="relative bg-white text-navy-950 overflow-hidden border-b border-slate-200/80">
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 relative z-10">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-7 space-y-3">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-50 border border-gold-200 text-gold-700 text-xs font-semibold">
                      <Sparkles className="w-3.5 h-3.5 text-gold-600" />
                      GSC 2027 · Membership Directory &amp; Global Map
                    </div>
                    <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-navy-950">
                      Registered{' '}
                      <span className="text-gold-600 italic">Participants</span>
                    </h1>
                    <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
                      All {doctors.length} GSC 2027 instructors and doctors ordered by faculty role
                      and latest NUCCA certification level (Dec 2026). Click{' '}
                      <strong>Edit Info</strong> on your card to complete missing details, photos,
                      social tagging, dinner RSVP, Dr. Russamano service, and equipment orders.
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        onClick={() => navigate({ view: 'edit', doctorId: doctors[0].id })}
                        className="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs inline-flex items-center gap-2 shadow-sm transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-gold-300" />
                        Fill Out My Missing Info
                      </button>
                      <button
                        onClick={() => navigate({ view: 'progress' })}
                        className="px-4 py-2.5 rounded-xl bg-gold-50 hover:bg-gold-100 text-gold-800 font-bold text-xs inline-flex items-center gap-2 border border-gold-300 transition-colors"
                      >
                        <BarChart3 className="w-3.5 h-3.5 text-gold-600" />
                        Certification Gantt Chart
                      </button>
                      <button
                        onClick={() =>
                          mapSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
                        }
                        className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-navy-900 font-semibold text-xs inline-flex items-center gap-2 border border-slate-200 transition-colors"
                      >
                        <MapPin className="w-3.5 h-3.5 text-gold-600" />
                        Jump to Map
                      </button>
                    </div>
                  </div>

                  {/* Directory KPI Panel */}
                  <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-white border border-slate-200/90 p-3.5 shadow-sm">
                      <Users className="w-4 h-4 text-gold-600 mb-1.5" />
                      <div className="text-2xl font-extrabold text-navy-950">{doctors.length}</div>
                      <div className="text-[11px] text-slate-500 font-medium">
                        Participating Doctors
                      </div>
                    </div>
                    <div className="rounded-2xl bg-white border border-slate-200/90 p-3.5 shadow-sm">
                      <Award className="w-4 h-4 text-gold-600 mb-1.5" />
                      <div className="text-2xl font-extrabold text-navy-950">
                        {summaryStats.instructors}
                      </div>
                      <div className="text-[11px] text-slate-500 font-medium">
                        GSC Faculty &amp; Director
                      </div>
                    </div>
                    <div className="rounded-2xl bg-white border border-slate-200/90 p-3.5 shadow-sm">
                      <Globe2 className="w-4 h-4 text-gold-600 mb-1.5" />
                      <div className="text-2xl font-extrabold text-navy-950">
                        {summaryStats.countries}
                      </div>
                      <div className="text-[11px] text-slate-500 font-medium">
                        Countries Represented
                      </div>
                    </div>
                    <div className="rounded-2xl bg-white border border-slate-200/90 p-3.5 shadow-sm">
                      <Sparkles className="w-4 h-4 text-emerald-600 mb-1.5" />
                      <div className="text-2xl font-extrabold text-navy-950">
                        {summaryStats.avgCompletion}%
                      </div>
                      <div className="text-[11px] text-slate-500 font-medium">
                        Avg. Info Completed
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
              {/* Interactive Global Participation Map */}
              <div ref={mapSectionRef}>
                <ParticipantMap
                  doctors={filteredDoctors}
                  focusedDoctorId={focusedMapDoctorId}
                  onSelectDoctor={setSelectedDoctor}
                  onEditDoctor={handleEditDoctor}
                />
              </div>

              {/* Filter & Search Bar */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search by doctor name, clinic, city, state, or country..."
                      className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
                    />
                  </div>
                  <div className="text-xs text-slate-500 font-medium">
                    Showing <strong className="text-navy-900">{filteredDoctors.length}</strong> of{' '}
                    {doctors.length} doctors · Ordered Instructors first, then highest level
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(
                    [
                      { id: 'all', label: `All Members (${doctors.length})` },
                      { id: 'instructors', label: `★ Chair & Instructors (${summaryStats.instructors})` },
                      { id: 'team_leaders', label: `★ Team Leaders (${summaryStats.teamLeaders})` },
                      { id: 'Board Certified', label: 'Board Certified' },
                      { id: 'Board Cert Candidacy', label: 'Board Cert Candidacy' },
                      { id: 'Level 3 Candidacy', label: 'Level 3 Candidacy' },
                      { id: 'Level 2 Candidacy', label: 'Level 2 Candidacy' },
                      { id: 'Level 1 Candidacy', label: 'Level 1 Candidacy' },
                    ] as const
                  ).map((pill) => (
                    <button
                      key={pill.id}
                      onClick={() => setTierFilter(pill.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                        tierFilter === pill.id
                          ? 'bg-navy-900 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-navy-900'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tiered Doctor Directory Sections */}
              {groupedSections.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                  <p className="text-base font-bold text-navy-900">No doctors match your search</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Try clearing your search query or switching the level filter.
                  </p>
                  <button
                    onClick={() => {
                      setSearch('');
                      setTierFilter('all');
                    }}
                    className="mt-4 px-4 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="space-y-10">
                  {(() => {
                    const boardCertGroup = groupedSections.find((g) => g.id === 'Board Certified');
                    const passedL3Group = groupedSections.find(
                      (g) => g.id === 'Board Cert Candidacy'
                    );
                    const combineBoardAndL3 = Boolean(boardCertGroup && passedL3Group);

                    return groupedSections.map((group) => {
                      if (combineBoardAndL3 && group.id === 'Board Cert Candidacy') {
                        return null;
                      }

                      if (combineBoardAndL3 && group.id === 'Board Certified' && boardCertGroup && passedL3Group) {
                        return (
                          <section
                            key="board-and-l3-combined"
                            className="grid grid-cols-1 lg:grid-cols-[minmax(0,calc((100%-48px)/4))_2px_minmax(0,1fr)] gap-y-8 lg:gap-x-5 items-stretch"
                          >
                            {/* Left: Board Certified (1 card — exact 4-col card width) */}
                            <div className="flex flex-col gap-4">
                              <div className="pb-2.5 border-b border-slate-200">
                                <div className="flex items-center gap-2 min-h-[36px]">
                                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-navy-950 whitespace-nowrap leading-none">
                                    Board Certified
                                  </h2>
                                  <span className="px-2.5 py-0.5 rounded-full bg-navy-100 text-navy-800 text-xs font-bold shrink-0">
                                    {boardCertGroup.items.length}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-500 mt-1 leading-snug">
                                  NUCCA Board Certified Doctor
                                </p>
                              </div>
                              <div className="grid grid-cols-1 gap-4 flex-1">
                                {boardCertGroup.items.map((doc) => (
                                  <DoctorCard
                                    key={doc.id}
                                    doctor={doc}
                                    onViewProfile={setSelectedDoctor}
                                    onEditDoctor={handleEditDoctor}
                                    onLocateOnMap={handleLocateOnMap}
                                  />
                                ))}
                              </div>
                            </div>

                            {/* Vertical Divider */}
                            <div
                              aria-hidden="true"
                              className="hidden lg:block w-[2px] rounded-full bg-gradient-to-b from-gold-300 via-gold-300/70 to-transparent self-stretch"
                            />

                            {/* Right: Passed Level 3 / Board Cert Candidacy */}
                            <div className="flex flex-col gap-4">
                              <div className="pb-2.5 border-b border-slate-200">
                                <div className="flex items-center gap-2 min-h-[36px]">
                                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-navy-950 whitespace-nowrap leading-none">
                                    Passed Level 3
                                  </h2>
                                  <span className="px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-800 text-xs font-bold shrink-0">
                                    {passedL3Group.items.length}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-500 mt-1 leading-snug">
                                  Board Cert Candidacy — Working on NUCCA Board Certification
                                </p>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 flex-1">
                                {passedL3Group.items.map((doc) => (
                                  <DoctorCard
                                    key={doc.id}
                                    doctor={doc}
                                    onViewProfile={setSelectedDoctor}
                                    onEditDoctor={handleEditDoctor}
                                    onLocateOnMap={handleLocateOnMap}
                                  />
                                ))}
                              </div>
                            </div>
                          </section>
                        );
                      }

                      return (
                        <section key={group.id} className="space-y-4">
                          <div className="flex flex-wrap items-end justify-between gap-2 pb-2 border-b border-slate-200">
                            <div>
                              <div className="flex items-center gap-2">
                                {group.isInstructorGroup && (
                                  <span className="w-2.5 h-2.5 rounded-full bg-gold-500" />
                                )}
                                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-navy-950">
                                  {group.title}
                                </h2>
                                <span className="px-2.5 py-0.5 rounded-full bg-navy-100 text-navy-800 text-xs font-bold">
                                  {group.items.length}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 mt-0.5">{group.subtitle}</p>
                            </div>
                          </div>

                          <div
                            className={
                              group.isInstructorGroup
                                ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3'
                                : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'
                            }
                          >
                            {group.items.map((doc) => (
                              <DoctorCard
                                key={doc.id}
                                doctor={doc}
                                compact={Boolean(group.isInstructorGroup)}
                                onViewProfile={setSelectedDoctor}
                                onEditDoctor={handleEditDoctor}
                                onLocateOnMap={handleLocateOnMap}
                              />
                            ))}
                          </div>
                        </section>
                      );
                    });
                  })()}
                </div>
              )}
            </div>
          </>
        )}

        {effectiveRoute.view === 'progress' && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <CertificationGantt
              doctors={doctors}
              onEditDoctor={(doc) => {
                if (isParticipant && matchedUserDoctor && !allowedEditDoctorSet.has(doc.id)) {
                  navigate({ view: 'edit', doctorId: matchedUserDoctor.id });
                } else {
                  handleEditDoctor(doc);
                }
              }}
              onSaveSteps={handleSaveDoctor}
            />
          </div>
        )}

        {effectiveRoute.view === 'sessions' && canAccessFacultyPages && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <SessionParticipationView
              doctors={doctors}
              onEditDoctor={handleEditDoctor}
              onSaveAttendance={handleSaveDoctor}
            />
          </div>
        )}

        {effectiveRoute.view === 'reading' && canAccessFacultyPages && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <ReadingAssignmentView
              doctors={doctors}
              currentUserEmail={currentUser.email}
              currentUserName={displayUserName}
              onSaveReading={handleSaveDoctor}
            />
          </div>
        )}

        {effectiveRoute.view === 'edit' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <DoctorEditorView
              doctors={doctors}
              selectedDoctorId={effectiveRoute.doctorId}
              loggedInDoctorId={matchedUserDoctor?.id}
              currentUserName={displayUserName}
              currentUserEmail={currentUser.email}
              isParticipantOnly={isParticipant}
              isTeamLeaderUser={isTeamLeaderUser}
              allowedEditDoctorIds={allowedEditDoctorIds}
              mustCompleteBeforeLP={participantNeedsCompletion}
              canSwitchProfile={canAccessFacultyPages || isTeamLeaderUser || !matchedUserDoctor}
              initialCaseTab={effectiveRoute.caseTab}
              focusCaseSectionKey={focusCaseKey}
              focusSectionId={effectiveRoute.focusSection}
              focusSectionKey={focusSectionKey}
              onSelectDoctorId={(id) => navigate({ view: 'edit', doctorId: id })}
              onSave={handleSaveDoctor}
              onBackToDirectory={() => navigate({ view: 'directory' })}
              onGoToLP={() => navigate({ view: 'home' })}
              onNotificationSent={() => void refreshNotifications()}
            />
          </div>
        )}

        {effectiveRoute.view === 'admin' && isAdmin && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <AdminDashboard
              doctors={doctors}
              overrides={overrides}
              authUser={{ ...currentUser, name: displayUserName }}
              googleClientId={auth.googleClientId}
              onRefreshAuth={refreshAuth}
              onEditDoctor={handleEditDoctor}
              onSaveDoctor={handleSaveDoctor}
              onImportOverrides={handleImportOverrides}
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200/80 py-6 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            <strong className="text-navy-900">GSC 2027 Doctor Portal</strong> · The Gregory Standard (GSC)
          </div>
          <div>
            USA · Canada · Japan · Australia · Philippines
          </div>
        </div>
      </footer>

      {/* Profile Detail Modal */}
      <DoctorDetailModal
        doctor={selectedDoctor}
        onClose={() => setSelectedDoctor(null)}
        onEdit={handleEditDoctor}
        onLocateOnMap={handleLocateOnMap}
      />
    </div>
  );
}
