export interface PeerReviewTeam {
  teamNumber: number;
  name: string;
  memberIds: string[];
  /** Official assigned Team Leaders marked in RED on the GSC 2027 Progress -> Peer Review Program sheet */
  leaderIds: string[];
  defaultWhatsappUrl: string;
  sheetNote?: string;
}

export const PEER_REVIEW_DRIVE_FOLDER_URL =
  'https://drive.google.com/drive/folders/11uxWzh-ZDNUxNmJwwxgJL_S0KofarTdi?usp=drive_link';

/**
 * Official Peer Review Program Teams, Assigned Red Team Leaders & WhatsApp Group Links
 * Synced directly from "GSC 2027 Progress" -> "Peer Review Program" tab (Dec 13, 2026).
 * All 28 participating doctors assigned across 7 four-doctor teams (Groups 3–9).
 * Red-highlighted doctors in the sheet ("Red team leader") are assigned as official Team Leaders.
 */
export const PEER_REVIEW_TEAMS: PeerReviewTeam[] = [
  {
    teamNumber: 3,
    name: 'Peer Review Group 3',
    memberIds: ['joe-perin', 'landon-burris', 'alan-barnes', 'miguel-flores'],
    leaderIds: [],
    defaultWhatsappUrl: 'https://chat.whatsapp.com/JNUDazSWFLkBuvxh5B3YMt?s=cl&p=i&iam=2',
  },
  {
    teamNumber: 4,
    name: 'Peer Review Group 4',
    memberIds: ['hutan-ghojallu', 'stanley-dombroski', 'tania-siqueira', 'luke-mccully'],
    leaderIds: ['stanley-dombroski', 'tania-siqueira'],
    defaultWhatsappUrl: 'https://chat.whatsapp.com/GLaigZoQccOF5rGj68wxQT?s=cl&p=i&iam=2',
  },
  {
    teamNumber: 5,
    name: 'Peer Review Group 5',
    memberIds: ['jim-moore', 'takanobu-nakaseko', 'bill-dawson', 'charlie-ross'],
    leaderIds: ['jim-moore', 'charlie-ross'],
    defaultWhatsappUrl: 'https://chat.whatsapp.com/BTuGCj9tWNJ9s3hwFMKwtK?s=cl&p=i&iam=2',
  },
  {
    teamNumber: 6,
    name: 'Peer Review Group 6',
    memberIds: ['amninder-gill', 'chris-dawson', 'drew-drummond', 'chad-frandsen'],
    leaderIds: ['amninder-gill', 'chad-frandsen'],
    defaultWhatsappUrl: 'https://chat.whatsapp.com/KqsjqDU08pVL7H6OdWOvI7?s=cl&p=i&iam=2',
  },
  {
    teamNumber: 7,
    name: 'Peer Review Group 7',
    memberIds: ['marie-biek', 'gabriel-tung', 'aaron-erhardt', 'carol-stoutland'],
    leaderIds: ['marie-biek'],
    defaultWhatsappUrl: 'https://chat.whatsapp.com/He3cdDMUn7RB29vuBi1Acz?s=cl&p=i&iam=2',
  },
  {
    teamNumber: 8,
    name: 'Peer Review Group 8',
    memberIds: ['reanna-plancich', 'kevin-carlson', 'patrick-lin', 'kinjal-shah'],
    leaderIds: ['patrick-lin', 'kinjal-shah'],
    defaultWhatsappUrl: 'https://chat.whatsapp.com/C5BaYn6LiPHIUmJ6i6EfRQ?s=cl&p=i&iam=2',
  },
  {
    teamNumber: 9,
    name: 'Peer Review Group 9',
    memberIds: ['tonia-rogers', 'nathaniel-rossi', 'vivek-soham', 'john-dunn'],
    leaderIds: ['tonia-rogers', 'nathaniel-rossi'],
    defaultWhatsappUrl: 'https://chat.whatsapp.com/ENtToj3EWLL7eS3a7K8fa8?s=cl&p=i&iam=2',
  },
];

export function getDoctorPeerTeams(doctorId: string): PeerReviewTeam[] {
  return PEER_REVIEW_TEAMS.filter((t) => t.memberIds.includes(doctorId));
}

export function isPeerTeamLeader(doctorId: string): boolean {
  return PEER_REVIEW_TEAMS.some((t) => t.leaderIds.includes(doctorId));
}

export function getLeaderPeerTeams(doctorId: string): PeerReviewTeam[] {
  return PEER_REVIEW_TEAMS.filter((t) => t.leaderIds.includes(doctorId));
}

export function getDefaultTeamLeaderIds(doctorId: string): string[] {
  const team = PEER_REVIEW_TEAMS.find((t) => t.memberIds.includes(doctorId));
  return team ? [...team.leaderIds] : [];
}

/**
 * Returns all doctor IDs in any Peer Review Group led by this Team Leader
 * (or all members of their Peer Review Group if elevated to team_leader role by Admin).
 */
export function getManagedTeamMemberIds(doctorId: string, hasTeamLeaderRole = false): string[] {
  const teams = hasTeamLeaderRole ? getDoctorPeerTeams(doctorId) : getLeaderPeerTeams(doctorId);
  const ids = new Set<string>([doctorId]);
  for (const t of teams) {
    for (const mid of t.memberIds) ids.add(mid);
  }
  return Array.from(ids);
}
