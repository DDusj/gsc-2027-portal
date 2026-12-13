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
 * Official Peer Review Program Teams & WhatsApp Group Links
 * Synced directly from "GSC 2027 Progress" -> "Peer Review Program" tab (Dec 13, 2026).
 * All 28 participating doctors assigned across 7 four-doctor teams (Groups 3–9).
 */
export const PEER_REVIEW_TEAMS: PeerReviewTeam[] = [
  {
    teamNumber: 3,
    name: 'Peer Review Group 3',
    memberIds: ['joe-perin', 'landon-burris', 'alan-barnes', 'miguel-flores'],
    defaultWhatsappUrl: 'https://chat.whatsapp.com/JNUDazSWFLkBuvxh5B3YMt?s=cl&p=i&iam=2',
  },
  {
    teamNumber: 4,
    name: 'Peer Review Group 4',
    memberIds: ['hutan-ghojallu', 'stanley-dombroski', 'tania-siqueira', 'luke-mccully'],
    defaultWhatsappUrl: 'https://chat.whatsapp.com/GLaigZoQccOF5rGj68wxQT?s=cl&p=i&iam=2',
  },
  {
    teamNumber: 5,
    name: 'Peer Review Group 5',
    memberIds: ['jim-moore', 'takanobu-nakaseko', 'bill-dawson', 'charlie-ross'],
    defaultWhatsappUrl: 'https://chat.whatsapp.com/BTuGCj9tWNJ9s3hwFMKwtK?s=cl&p=i&iam=2',
  },
  {
    teamNumber: 6,
    name: 'Peer Review Group 6',
    memberIds: ['amninder-gill', 'chris-dawson', 'drew-drummond', 'chad-frandsen'],
    defaultWhatsappUrl: 'https://chat.whatsapp.com/KqsjqDU08pVL7H6OdWOvI7?s=cl&p=i&iam=2',
  },
  {
    teamNumber: 7,
    name: 'Peer Review Group 7',
    memberIds: ['marie-biek', 'gabriel-tung', 'aaron-erhardt', 'carol-stoutland'],
    defaultWhatsappUrl: 'https://chat.whatsapp.com/He3cdDMUn7RB29vuBi1Acz?s=cl&p=i&iam=2',
  },
  {
    teamNumber: 8,
    name: 'Peer Review Group 8',
    memberIds: ['reanna-plancich', 'kevin-carlson', 'patrick-lin', 'kinjal-shah'],
    defaultWhatsappUrl: 'https://chat.whatsapp.com/C5BaYn6LiPHIUmJ6i6EfRQ?s=cl&p=i&iam=2',
  },
  {
    teamNumber: 9,
    name: 'Peer Review Group 9',
    memberIds: ['tonia-rogers', 'nathaniel-rossi', 'vivek-soham', 'john-dunn'],
    defaultWhatsappUrl: 'https://chat.whatsapp.com/ENtToj3EWLL7eS3a7K8fa8?s=cl&p=i&iam=2',
  },
];

export function getDoctorPeerTeams(doctorId: string): PeerReviewTeam[] {
  return PEER_REVIEW_TEAMS.filter((t) => t.memberIds.includes(doctorId));
}
