import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  KeyRound,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { AccessLevel, DoctorProfile, PortalUser } from '../types';
import {
  bulkSeedRosterUsers,
  configureGoogleClientId,
  deletePortalUser,
  listPortalUsers,
  upsertPortalUser,
} from '../utils/authApi';
import { formatMemberName } from '../utils/doctorHelpers';
import { getDoctorPeerTeams, isPeerTeamLeader } from '../data/peerReviewTeams';

interface AccessControlPanelProps {
  doctors: DoctorProfile[];
  currentGoogleClientId: string;
  onGoogleClientIdUpdated: () => Promise<void>;
}

export const AccessControlPanel: React.FC<AccessControlPanelProps> = ({
  doctors,
  currentGoogleClientId,
  onGoogleClientIdUpdated,
}) => {
  const [users, setUsers] = useState<PortalUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newLevel, setNewLevel] = useState<AccessLevel>('member');
  const [newDoctorId, setNewDoctorId] = useState('');
  const [clientIdDraft, setClientIdDraft] = useState(currentGoogleClientId);
  const [busyEmail, setBusyEmail] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listPortalUsers();
      setUsers(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load portal users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const flash = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 3500);
  };

  const handleSetLevel = async (email: string, accessLevel: AccessLevel, name?: string, doctorId?: string) => {
    setBusyEmail(email);
    setError(null);
    try {
      const next = await upsertPortalUser({ email, name, accessLevel, doctorId });
      setUsers(next);
      flash(`Updated ${email} → ${accessLevel.toUpperCase()}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update access level');
    } finally {
      setBusyEmail(null);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim()) return;
    setError(null);
    try {
      const next = await upsertPortalUser({
        email: newEmail.trim().toLowerCase(),
        name: newName.trim(),
        accessLevel: newLevel,
        doctorId: newDoctorId,
      });
      setUsers(next);
      setNewEmail('');
      setNewName('');
      setNewDoctorId('');
      flash(`Granted ${newLevel.toUpperCase()} access to ${newEmail.trim()}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add user');
    }
  };

  const handleSeedRoster = async (mode: 'approve_all' | 'pending_all') => {
    setError(null);
    const entries = doctors
      .filter((d) => d.email && d.email.includes('@'))
      .map((d) => ({
        email: d.email.trim().toLowerCase(),
        name: formatMemberName(d),
        accessLevel: (
          mode === 'pending_all'
            ? 'pending'
            : d.isInstructor
              ? 'instructor'
              : isPeerTeamLeader(d.id)
                ? 'team_leader'
                : 'member'
        ) as AccessLevel,
        doctorId: d.id,
      }));
    try {
      const next = await bulkSeedRosterUsers(entries);
      setUsers(next);
      flash(
        mode === 'approve_all'
          ? `Pre-approved all ${entries.length} registered GSC 2027 roster emails`
          : `Seeded ${entries.length} registered roster emails as Pending`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bulk update failed');
    }
  };

  const handleDelete = async (email: string) => {
    if (!window.confirm(`Remove ${email} from portal access list?`)) return;
    setBusyEmail(email);
    try {
      const next = await deletePortalUser(email);
      setUsers(next);
      flash(`Removed ${email}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setBusyEmail(null);
    }
  };

  const handleUpdateClientId = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await configureGoogleClientId(clientIdDraft.trim());
      await onGoogleClientIdUpdated();
      flash('Updated Google OAuth Client ID');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update Client ID');
    }
  };

  const pendingUsers = users.filter((u) => u.accessLevel === 'pending');

  return (
    <div className="space-y-6">
      {/* Admin-Only Policy Banner */}
      <div className="rounded-2xl bg-navy-950 text-white p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-gold-300 text-xs font-extrabold uppercase tracking-wider">
            <Shield className="w-4 h-4" />
            Google Account Access Control · Admins Only
          </div>
          <p className="text-xs text-slate-300 max-w-2xl">
            Portal Administration is permanently restricted to{' '}
            <strong className="text-white">Lisa Dickholtz (Chair of the GSC)</strong> and{' '}
            <strong className="text-white">Dr. Daiki Ishiyama (GSC Director)</strong> only. Grant
            or revoke Member, Team Leader (can edit own group&apos;s profiles), or Instructor access
            levels for Google accounts below.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleSeedRoster('approve_all')}
            className="px-3.5 py-2 rounded-xl bg-gold-500 hover:bg-gold-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
          >
            <UserCheck className="w-3.5 h-3.5" />
            Pre-Approve All {doctors.length} Roster Emails
          </button>
          <button
            type="button"
            onClick={load}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}
      {statusMsg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-900 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          {statusMsg}
        </div>
      )}

      {/* Pending Approvals Queue */}
      {pendingUsers.length > 0 && (
        <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/70 p-4 space-y-3">
          <div className="flex items-center gap-2 text-amber-950 font-extrabold text-sm">
            <Clock className="w-4 h-4 text-amber-700" />
            Pending Google Login Approval ({pendingUsers.length})
          </div>
          <div className="space-y-2">
            {pendingUsers.map((u) => (
              <div
                key={u.email}
                className="bg-white rounded-xl border border-amber-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  {u.picture ? (
                    <img src={u.picture} alt={u.name} className="w-8 h-8 rounded-full" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-900 text-xs font-bold flex items-center justify-center">
                      {(u.name || u.email).slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="text-xs font-bold text-navy-950">{u.name || u.email}</div>
                    <div className="text-[11px] text-slate-500">{u.email}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busyEmail === u.email}
                    onClick={() => handleSetLevel(u.email, 'member', u.name, u.doctorId)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                  >
                    Grant Member
                  </button>
                  <button
                    type="button"
                    disabled={busyEmail === u.email}
                    onClick={() => handleSetLevel(u.email, 'team_leader', u.name, u.doctorId)}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                  >
                    Grant Team Leader
                  </button>
                  <button
                    type="button"
                    disabled={busyEmail === u.email}
                    onClick={() => handleSetLevel(u.email, 'instructor', u.name, u.doctorId)}
                    className="px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold"
                  >
                    Grant Instructor
                  </button>
                  <button
                    type="button"
                    disabled={busyEmail === u.email}
                    onClick={() => handleSetLevel(u.email, 'denied', u.name, u.doctorId)}
                    className="px-3 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-bold"
                  >
                    Deny
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pre-Approve / Add Google Account Form */}
      <form
        onSubmit={handleAddUser}
        className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
      >
        <div className="text-xs font-extrabold uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-gold-600" />
          Add or Pre-Approve a Member&apos;s Google Account Email
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <input
            type="email"
            required
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="doctor@gmail.com"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-navy-500"
          />
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Member Name (optional)"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-navy-500"
          />
          <select
            value={newLevel}
            onChange={(e) => setNewLevel(e.target.value as AccessLevel)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white font-semibold"
          >
            <option value="member">Member (Participant)</option>
            <option value="team_leader">Team Leader (Own + Group Edit)</option>
            <option value="instructor">Instructor (Faculty)</option>
            <option value="pending">Pending Approval</option>
            <option value="denied">Denied</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold"
          >
            Save Access Level
          </button>
        </div>
      </form>

      {/* Full Portal Users Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-navy-900">
            <Users className="w-4 h-4 text-gold-600" />
            Portal Access Directory ({users.length} Google Accounts)
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10.5px] uppercase tracking-wider text-slate-500">
                <th className="px-4 py-2.5">Google Account</th>
                <th className="px-4 py-2.5">Access Level</th>
                <th className="px-4 py-2.5">Last Sign-In</th>
                <th className="px-4 py-2.5">Granted By</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    No users logged yet. Click &ldquo;Pre-Approve All Roster Emails&rdquo; or wait
                    for members to sign in with Google.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.email} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        {u.picture ? (
                          <img src={u.picture} alt={u.name} className="w-7 h-7 rounded-full" />
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-navy-100 text-navy-800 text-[11px] font-bold flex items-center justify-center">
                            {(u.name || u.email).slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-navy-950 flex items-center gap-1.5 flex-wrap">
                            <span>{u.name || '—'}</span>
                            {(u.accessLevel === 'team_leader' ||
                              (u.doctorId && isPeerTeamLeader(u.doctorId))) && (
                              <span className="px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 text-[9.5px] font-extrabold whitespace-nowrap">
                                ★ Team Leader
                                {u.doctorId && getDoctorPeerTeams(u.doctorId)[0]
                                  ? ` · Grp ${getDoctorPeerTeams(u.doctorId)[0].teamNumber}`
                                  : ''}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      {u.isAdmin ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gold-100 text-amber-950 border border-gold-300 text-[10.5px] font-extrabold">
                          <Shield className="w-3 h-3 text-gold-700" />
                          GSC Admin (Locked)
                        </span>
                      ) : (
                        <select
                          value={u.accessLevel}
                          disabled={busyEmail === u.email}
                          onChange={(e) =>
                            handleSetLevel(u.email, e.target.value as AccessLevel, u.name, u.doctorId)
                          }
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold bg-white"
                        >
                          <option value="member">Member</option>
                          <option value="team_leader">Team Leader (Group Edit)</option>
                          <option value="instructor">Instructor</option>
                          <option value="pending">Pending Approval</option>
                          <option value="denied">Denied</option>
                        </select>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">
                      {u.lastLoginAt
                        ? new Date(u.lastLoginAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })
                        : 'Never signed in'}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">{u.grantedBy || '—'}</td>
                    <td className="px-4 py-2.5 text-right">
                      {!u.isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleDelete(u.email)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          title="Remove user"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Google OAuth Client ID Settings */}
      <form
        onSubmit={handleUpdateClientId}
        className="bg-slate-50 rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-end gap-3"
      >
        <div className="flex-1">
          <label className="block text-[11px] font-bold text-navy-900 mb-1 flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5 text-gold-600" />
            Google OAuth Web Client ID
          </label>
          <input
            type="text"
            value={clientIdDraft}
            onChange={(e) => setClientIdDraft(e.target.value)}
            placeholder="xxxx.apps.googleusercontent.com"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold shrink-0"
        >
          Update Client ID
        </button>
      </form>
    </div>
  );
};
