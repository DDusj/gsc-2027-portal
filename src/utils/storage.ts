import { DoctorOverride, OverridesRecord } from '../types';

const LS_KEY = 'gsc_2027_portal_overrides_v1';

export function readLocalOverrides(): OverridesRecord {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as OverridesRecord) : {};
  } catch {
    return {};
  }
}

export function writeLocalOverrides(overrides: OverridesRecord): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(overrides));
  } catch {
    // ignore storage quota errors
  }
}

export async function loadOverrides(): Promise<OverridesRecord> {
  const local = readLocalOverrides();
  try {
    const res = await fetch('/api/overrides');
    if (res.ok) {
      const remote = (await res.json()) as OverridesRecord;
      const merged = { ...local, ...remote };
      writeLocalOverrides(merged);
      return merged;
    }
  } catch {
    // static fallback
  }
  return local;
}

export async function saveDoctorOverride(
  id: string,
  patch: DoctorOverride,
  currentOverrides: OverridesRecord
): Promise<OverridesRecord> {
  const next: OverridesRecord = {
    ...currentOverrides,
    [id]: {
      ...(currentOverrides[id] || {}),
      ...patch,
      updatedAt: new Date().toISOString(),
    },
  };
  writeLocalOverrides(next);
  try {
    const res = await fetch('/api/overrides', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, patch }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.overrides) {
        writeLocalOverrides(data.overrides);
        return data.overrides as OverridesRecord;
      }
    }
  } catch {
    // static fallback already saved to localStorage
  }
  return next;
}

export async function replaceAllOverrides(overrides: OverridesRecord): Promise<OverridesRecord> {
  writeLocalOverrides(overrides);
  try {
    await fetch('/api/overrides', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ replaceAll: true, overrides }),
    });
  } catch {
    // static fallback
  }
  return overrides;
}
