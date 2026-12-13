import { AccessLevel, AuthSessionState, PortalUser } from '../types';

export async function fetchAuthMe(): Promise<AuthSessionState> {
  const res = await fetch('/api/auth/me', { cache: 'no-store', credentials: 'same-origin' });
  if (!res.ok) {
    throw new Error('Failed to check authentication state');
  }
  return (await res.json()) as AuthSessionState;
}

export async function signInWithGoogleCredential(credential: string): Promise<AuthSessionState> {
  const res = await fetch('/api/auth/google', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ credential }),
  });
  const data = (await res.json()) as AuthSessionState & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Google Sign-In failed');
  }
  return data;
}

export async function signOutPortal(): Promise<void> {
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
}

export async function configureGoogleClientId(
  clientId: string,
  setupCode?: string
): Promise<{ ok: boolean; googleClientId?: string; error?: string }> {
  const res = await fetch('/api/auth/setup-google-client', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clientId, setupCode }),
  });
  const data = (await res.json()) as { ok: boolean; googleClientId?: string; error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Failed to save Google Client ID');
  }
  return data;
}

export async function listPortalUsers(): Promise<PortalUser[]> {
  const res = await fetch('/api/admin/users', { cache: 'no-store', credentials: 'same-origin' });
  const data = (await res.json()) as { ok?: boolean; users?: PortalUser[]; error?: string };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || 'Admin permission required');
  }
  return data.users ?? [];
}

export async function upsertPortalUser(payload: {
  email: string;
  name?: string;
  accessLevel: AccessLevel;
  doctorId?: string;
}): Promise<PortalUser[]> {
  const res = await fetch('/api/admin/users', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as { ok?: boolean; users?: PortalUser[]; error?: string };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || 'Failed to update access level');
  }
  return data.users ?? [];
}

export async function bulkSeedRosterUsers(
  entries: { email: string; name: string; accessLevel: AccessLevel; doctorId: string }[]
): Promise<PortalUser[]> {
  const res = await fetch('/api/admin/users', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bulk: entries }),
  });
  const data = (await res.json()) as { ok?: boolean; users?: PortalUser[]; error?: string };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || 'Failed to bulk update users');
  }
  return data.users ?? [];
}

export async function deletePortalUser(email: string): Promise<PortalUser[]> {
  const res = await fetch(`/api/admin/users?email=${encodeURIComponent(email)}`, {
    method: 'DELETE',
    credentials: 'same-origin',
  });
  const data = (await res.json()) as { ok?: boolean; users?: PortalUser[]; error?: string };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || 'Failed to remove user');
  }
  return data.users ?? [];
}
