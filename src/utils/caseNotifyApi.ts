import { CaseUploadNotification } from '../types';

export async function fetchCaseNotifications(): Promise<CaseUploadNotification[]> {
  try {
    const res = await fetch('/api/case-notifications', { cache: 'no-store' });
    if (!res.ok) return [];
    const data = (await res.json()) as { ok?: boolean; notifications?: CaseUploadNotification[] };
    return Array.isArray(data.notifications) ? data.notifications : [];
  } catch {
    return [];
  }
}

export async function sendCaseUploadNotification(payload: {
  doctorId: string;
  doctorName: string;
  category: 'peer_review' | 'gsc_2027';
  setTitle: string;
  portalUrl: string;
  files: { label: string; fileName: string; url: string }[];
  recipientIds: string[];
  recipientEmails: string[];
}): Promise<boolean> {
  try {
    const res = await fetch('/api/case-notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function markCaseNotificationsRead(opts: {
  id?: string;
  markAll?: boolean;
}): Promise<void> {
  try {
    await fetch('/api/case-notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(opts),
    });
  } catch {
    // ignore
  }
}
