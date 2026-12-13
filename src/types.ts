export type CandidacyLevel =
  | 'GSC Chair'
  | 'Board Certified'
  | 'Board Cert Candidacy'
  | 'Level 3 Candidacy'
  | 'Level 2 Candidacy'
  | 'Level 1 Candidacy'
  | 'Working on Level 1';

export type CredentialRole =
  | 'GSC Chair'
  | 'GSC Director'
  | 'GSC Instructor'
  | 'Participant - Doctor';

export type Gsc2027EligibilityStatus = 'Qualified' | 'Exempt' | 'In Review' | 'Action Needed';

export interface Gsc2027Requirement {
  status: Gsc2027EligibilityStatus;
  summary: string;
  detail?: string;
}

export type AccessLevel = 'admin' | 'instructor' | 'team_leader' | 'member' | 'pending' | 'denied';

export interface PortalUser {
  email: string;
  name: string;
  picture: string;
  accessLevel: AccessLevel;
  doctorId: string;
  grantedBy: string;
  lastLoginAt: string;
  createdAt: string;
  updatedAt: string;
  isAdmin: boolean;
}

export interface AuthSessionState {
  googleClientId: string;
  authenticated: boolean;
  user: PortalUser | null;
}

export type SocialPlatformKey =
  | 'facebook'
  | 'facebookPersonal'
  | 'instagram'
  | 'x'
  | 'threads'
  | 'tiktok'
  | 'youtube';

export type CertSubmissionResult = 'PASS' | 'NO PASS' | 'In Review' | 'OK' | '';

export interface CertSubmissionStatus {
  lastSubmissionDate?: string; // ISO YYYY-MM-DD
  lastSubmissionResult?: CertSubmissionResult;
  lastSubmissionDetail?: string; // e.g. "L3 2nd Set · Dr. Ishiyama"
  registrationDate?: string; // e.g. "2026-09-23" or "Grandfathered" or "NEED payment"
}

export interface SocialHandleEntry {
  value: string;
  optOut: boolean;
}

export type SocialMediaMap = Record<SocialPlatformKey, SocialHandleEntry>;

export type TShirtSize = '' | 'None' | 'XS' | 'S' | 'M' | 'L' | 'XL' | '2XL' | '3XL';

export type RussamanoReservation =
  | ''
  | 'Not Needed'
  | 'Feb 2nd'
  | 'Feb 3rd'
  | 'Both Feb 2nd & 3rd';

export type RussamanoServiceType =
  | ''
  | 'Checkup / Adjustment ($100)'
  | 'New X-Rays & Adjustment ($300)';

export type YesNoPending = '' | 'Yes' | 'No';

export type RoommateStatus = '' | 'Solo' | 'Looking' | 'Matched';

export interface EventPreferences {
  preferredDrinks: string;
  dietaryRestrictions: string;
  stayingAtHotel?: YesNoPending; // 'Yes' = Hampton Inn Carefree, 'No' = Staying elsewhere
  alternateLodging?: string; // Where do you stay? (when stayingAtHotel === 'No')
  roomBooked?: YesNoPending;
  roommateStatus?: RoommateStatus;
  roommateDoctorId?: string;
  roommateNotes?: string;
  xrayPracticalTop3?: string[]; // Ordered [choice1, choice2, choice3] slot IDs
  xrayPracticalRequestedAt?: string; // ISO timestamp for first-come, first-served order
  xrayPracticalAssignedSlot?: string; // Assigned slot ID by Admin / FCFS
  adjustmentGroupLeaders?: string[]; // Up to 2 doctor IDs picked as leaders from Peer Review Group
  thursdayDinnerRsvp: YesNoPending;
  thursdayAdditionalGuests: number;
  fridayDinnerRsvp: YesNoPending;
  fridayAdditionalGuests: number;
  wednesdayDinnerRsvp?: YesNoPending;
  saturdayDinnerRsvp?: YesNoPending;
  dinnerGuestNotes: string;
  extraTShirtSize: TShirtSize;
  extraTShirtQty: number;
  hasGscCoordinator: YesNoPending;
  buyExtraCoordinator: YesNoPending;
  extraCoordinatorQty: number;
  russamanoService: RussamanoReservation;
  russamanoServiceType?: RussamanoServiceType;
  russamanoNotes: string;
  wantVertexSquare: YesNoPending;
  vertexSquareQty: number;
  wantStansHipCalipers: YesNoPending;
  stansHipCalipersQty: number;
}

export interface DoctorProfile {
  id: string;
  firstName: string;
  lastName: string;
  preferredNickname?: string;
  certificateName?: string;
  email: string;
  cellPhone: string;
  credential: CredentialRole;
  isInstructor: boolean;
  candidacyLevel: CandidacyLevel;
  yearsPracticing: string;
  // Business Info
  clinicName: string;
  clinicAddress: string;
  city: string;
  stateRegion: string;
  country: string;
  postalCode: string;
  businessPhone: string;
  website: string;
  doctorPhotoUrl: string;
  officePhotoUrl: string;
  officePhotoCaption?: string;
  // Map Coordinates
  lat: number;
  lng: number;
  // Social Media
  socialMedia: SocialMediaMap;
  // Event & Logistics Preferences
  eventPreferences: EventPreferences;
  // NUCCA Certification Step IDs completed (optional override of level baseline)
  completedCertSteps?: string[];
  // Latest NUCCA X-ray submission & review request status
  certSubmission?: CertSubmissionStatus;
  // GSC 2027 Participation Requirement (Jan 15, 2027 deadline)
  gsc2027Requirement?: Gsc2027Requirement;
  // Remote GSC 2027 Sessions & Mini-GSC attendance IDs
  attendedSessions?: string[];
  // Sessions where this doctor presented (or is scheduled to present) a clinical case
  casePresentedSessions?: string[];
  // Structured Certification-Style Case Uploads (Peer Review & For GSC 2027)
  caseSubmissions?: DoctorCaseSubmissions;
  // Required Reading Assignment ("Integrity: Without It, Nothing Works")
  readingAssignment?: DoctorReadingAssignment;
  // NUCCA Certification Goal Setting & Auto-Suggested Set Schedule
  certGoals?: DoctorCertGoals;
  // Instructor Expense Reimbursement Receipts (per GSC Instructor Agreement caps)
  reimbursementReceipts?: InstructorReimbursementReceipt[];
  // Mandatory No-Recording & Confidentiality Consent Form Sign-Off
  noRecordingConsent?: NoRecordingConsent;
  // Metadata
  updatedAt?: string;
}

export interface DoctorOverride {
  firstName?: string;
  lastName?: string;
  preferredNickname?: string;
  certificateName?: string;
  email?: string;
  cellPhone?: string;
  candidacyLevel?: CandidacyLevel;
  yearsPracticing?: string;
  clinicName?: string;
  clinicAddress?: string;
  city?: string;
  stateRegion?: string;
  country?: string;
  postalCode?: string;
  businessPhone?: string;
  website?: string;
  doctorPhotoUrl?: string;
  officePhotoUrl?: string;
  lat?: number;
  lng?: number;
  socialMedia?: Partial<SocialMediaMap>;
  eventPreferences?: Partial<EventPreferences>;
  completedCertSteps?: string[];
  certSubmission?: CertSubmissionStatus;
  gsc2027Requirement?: Gsc2027Requirement;
  attendedSessions?: string[];
  casePresentedSessions?: string[];
  caseSubmissions?: DoctorCaseSubmissions;
  readingAssignment?: DoctorReadingAssignment;
  certGoals?: DoctorCertGoals;
  reimbursementReceipts?: InstructorReimbursementReceipt[];
  noRecordingConsent?: NoRecordingConsent;
  updatedAt?: string;
}

export type OverridesRecord = Record<string, DoctorOverride>;

export interface DoctorMediaItem {
  id: string;
  doctorId: string;
  folderName: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: string;
  url: string;
}

export type XraySlotKey =
  | 'preLateral'
  | 'preNasium'
  | 'preVertex'
  | 'preOther'
  | 'postLateral'
  | 'postNasium'
  | 'postVertex'
  | 'postOther';

export interface UploadedXrayRef {
  mediaId: string;
  fileName: string;
  url: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export type XraySetFiles = Partial<Record<XraySlotKey, UploadedXrayRef>>;

export type PeerGroupReviewStatus =
  | 'not_reviewed'
  | 'scheduled'
  | 'discrepancy_resubmit'
  | 'reviewed_approved';

export type GscRemoteSessionStatus =
  | 'waiting_group_review'
  | 'ready_for_remote'
  | 'scheduled_remote'
  | 'presented_completed';

export interface CaseCommentEntry {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface PeerReviewCaseSet {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  files: XraySetFiles;
  peerGroupStatus: PeerGroupReviewStatus;
  peerGroupReviewedDate?: string;
  gscRemoteStatus: GscRemoteSessionStatus;
  gscRemoteSessionLabel?: string;
  caseHistory: string;
  questionsToGroup: string;
  comments?: CaseCommentEntry[];
  lastNotifiedAt?: string;
  whatsappRemindedAt?: string;
}

export interface Gsc2027CaseSet {
  setNumber: 1 | 2;
  title: string;
  updatedAt?: string;
  files: XraySetFiles;
  submitted: boolean;
  submittedAt?: string;
  caseHistory: string;
  questionsToGroup: string;
  comments?: CaseCommentEntry[];
  lastNotifiedAt?: string;
  whatsappRemindedAt?: string;
}

export interface CaseUploadNotification {
  id: string;
  doctorId: string;
  doctorName: string;
  category: 'peer_review' | 'gsc_2027';
  setTitle: string;
  portalUrl: string;
  files: { label: string; fileName: string; url: string }[];
  recipientIds: string[];
  recipientEmails: string[];
  isRead: boolean;
  createdAt: string;
}

export interface DoctorCaseSubmissions {
  teamWhatsappUrl?: string;
  presentationCompletedOverride?: boolean;
  presentationCompletedDate?: string;
  peerReviewSets: PeerReviewCaseSet[];
  gsc2027Sets: [Gsc2027CaseSet, Gsc2027CaseSet];
}

export interface ReadingSignOffEntry {
  discovered: string;
  signedName: string;
  signedDate: string; // YYYY-MM-DD
  completed: boolean;
  updatedAt?: string;
}

export interface DoctorReadingAssignment {
  listenedChapters?: string[];
  december2026?: ReadingSignOffEntry;
  january2027?: ReadingSignOffEntry;
}

export interface DoctorCertGoals {
  level1TargetDate?: string; // YYYY-MM-DD
  level2TargetDate?: string; // YYYY-MM-DD
  level3TargetDate?: string; // YYYY-MM-DD
  boardCertTargetDate?: string; // YYYY-MM-DD
  commitmentNote?: string;
  updatedAt?: string;
}

export type ReimbursementCategory = 'airfare' | 'transportation' | 'course_supplies';

export type ReimbursementStatus = 'submitted' | 'approved' | 'reimbursed' | 'needs_info';

export interface InstructorReimbursementReceipt {
  id: string;
  category: ReimbursementCategory;
  date: string; // YYYY-MM-DD
  vendor: string;
  description: string;
  amount: number;
  mediaId?: string;
  fileName?: string;
  fileUrl?: string;
  contentType?: string;
  sizeBytes?: number;
  status: ReimbursementStatus;
  adminNote?: string;
  uploadedAt: string;
}

export interface NoRecordingConsent {
  agreed: boolean;
  signedName: string;
  signedDate: string; // YYYY-MM-DD
  signedAt?: string; // ISO timestamp
}


