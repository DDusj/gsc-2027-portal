export type CandidacyLevel =
  | 'Board Certified'
  | 'Board Cert Candidacy'
  | 'Level 3 Candidacy'
  | 'Level 2 Candidacy'
  | 'Level 1 Candidacy'
  | 'Working on Level 1';

export type CredentialRole = 'GSC Director' | 'GSC Instructor' | 'Participant - Doctor';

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

export type YesNoPending = '' | 'Yes' | 'No';

export interface EventPreferences {
  preferredDrinks: string;
  dietaryRestrictions: string;
  thursdayDinnerRsvp: YesNoPending;
  thursdayAdditionalGuests: number;
  fridayDinnerRsvp: YesNoPending;
  fridayAdditionalGuests: number;
  dinnerGuestNotes: string;
  extraTShirtSize: TShirtSize;
  extraTShirtQty: number;
  hasGscCoordinator: YesNoPending;
  buyExtraCoordinator: YesNoPending;
  extraCoordinatorQty: number;
  russamanoService: RussamanoReservation;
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
  // Remote GSC 2027 Sessions & Mini-GSC attendance IDs
  attendedSessions?: string[];
  // Metadata
  updatedAt?: string;
}

export interface DoctorOverride {
  firstName?: string;
  lastName?: string;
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
  attendedSessions?: string[];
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

