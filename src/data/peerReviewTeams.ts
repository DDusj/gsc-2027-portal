import { GSC_WHATSAPP_GROUP_URL } from './gscSessions';

export interface PeerReviewTeam {
  teamNumber: number;
  name: string;
  memberIds: string[];
  defaultWhatsappUrl: string;
  sheetNote?: string;
}

export const PEER_REVIEW_DRIVE_FOLDER_URL =
  'https://drive.google.com/drive/folders/11uxWzh-ZDNUxNmJwwxgJL_S0KofarTdi?usp=drive_link';

/**
 * Official Peer Review Program Teams from "GSC 2027 Progress" (Peer Review Program tab).
 * Team-specific WhatsApp links default to the main GSC 2027 WhatsApp group until a
 * team-specific invite link is saved by the team or an Admin.
 */
export const PEER_REVIEW_TEAMS: PeerReviewTeam[] = [
  {
    teamNumber: 1,
    name: 'Peer Review Team 1',
    memberIds: ['kinjal-shah', 'patrick-lin'],
    defaultWhatsappUrl: GSC_WHATSAPP_GROUP_URL,
    sheetNote: 'Group 1',
  },
  {
    teamNumber: 2,
    name: 'Peer Review Team 2',
    memberIds: ['charlie-ross', 'chad-frandsen'],
    defaultWhatsappUrl: GSC_WHATSAPP_GROUP_URL,
    sheetNote: 'Group 2',
  },
  {
    teamNumber: 3,
    name: 'Peer Review Team 3',
    memberIds: ['joe-perin', 'landon-burris', 'alan-barnes'],
    defaultWhatsappUrl: GSC_WHATSAPP_GROUP_URL,
    sheetNote: 'Group 3',
  },
  {
    teamNumber: 4,
    name: 'Peer Review Team 4',
    memberIds: ['hutan-ghojallu', 'stanley-dombroski', 'tania-siqueira'],
    defaultWhatsappUrl: GSC_WHATSAPP_GROUP_URL,
    sheetNote: 'Group 4',
  },
  {
    teamNumber: 5,
    name: 'Peer Review Team 5',
    memberIds: ['jim-moore', 'takanobu-nakaseko', 'bill-dawson'],
    defaultWhatsappUrl: GSC_WHATSAPP_GROUP_URL,
    sheetNote: 'Group 5',
  },
  {
    teamNumber: 6,
    name: 'Peer Review Team 6',
    memberIds: ['amninder-gill', 'chris-dawson', 'drew-drummond'],
    defaultWhatsappUrl: GSC_WHATSAPP_GROUP_URL,
    sheetNote: 'Group 6',
  },
  {
    teamNumber: 7,
    name: 'Peer Review Team 7',
    memberIds: ['marie-biek', 'gabriel-tung', 'aaron-erhardt'],
    defaultWhatsappUrl: GSC_WHATSAPP_GROUP_URL,
    sheetNote: 'Group 7',
  },
  {
    teamNumber: 8,
    name: 'Peer Review Team 8',
    memberIds: ['reanna-plancich', 'kevin-carlson', 'patrick-lin'],
    defaultWhatsappUrl: GSC_WHATSAPP_GROUP_URL,
    sheetNote: 'Group 8',
  },
  {
    teamNumber: 9,
    name: 'Peer Review Team 9',
    memberIds: ['tonia-rogers', 'nathaniel-rossi', 'vivek-soham'],
    defaultWhatsappUrl: GSC_WHATSAPP_GROUP_URL,
    sheetNote: 'Group 9',
  },
];

export function getDoctorPeerTeams(doctorId: string): PeerReviewTeam[] {
  return PEER_REVIEW_TEAMS.filter((t) => t.memberIds.includes(doctorId));
}
